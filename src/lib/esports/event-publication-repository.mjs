import { isDeepStrictEqual } from 'node:util';
import pg from 'pg';
import { allowedSource, validateCompetition } from './automation-model.mjs';
import { applyCompetitionScoring } from './competition-scoring.mjs';
import { competitionPublishIssues } from './competition-publication.mjs';

export function eventPublicationRepositoryForUrl(connectionString) {
  const pool = new pg.Pool({ connectionString, max: 3, connectionTimeoutMillis: 5000 });
  pool.on('error', () => {});
  return new EventPublicationRepository(pool);
}

export class EventPublicationError extends Error {}

export class EventPublicationRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async transaction(operation, readOnly = false) {
    const client = await this.pool.connect();
    let discard = false;
    try {
      await client.query(readOnly ? 'begin isolation level repeatable read read only' : 'begin');
      await client.query('set local role esports_studio_adapter');
      const result = await operation(client);
      await client.query('commit');
      return result;
    } catch (error) {
      try { await client.query('rollback'); } catch { discard = true; }
      throw error;
    } finally {
      client.release(discard);
    }
  }

  async importPublication({ document, publishedAt, canonicalPath, aliases = [], news = [], newsCategories = [], initialDraft = document, isPublished = true }) {
    const { id, game } = document;
    const timestamp = new Date(publishedAt).toISOString();
    const expectedPaths = [{ path: canonicalPath, canonical: true }, ...aliases.map(path => ({ path, canonical: false }))];
    return this.transaction(async client => {
      const inserted = await client.query(`insert into esports_events.events (id, game) values ($1, $2)
        on conflict (id) do nothing`, [id, game]);
      let insertedNews = 0;
      if (inserted.rowCount) {
        await client.query(`insert into esports_events.event_paths (path, event_id, canonical)
          select path, $1, canonical from jsonb_to_recordset($2::jsonb) as paths(path text, canonical boolean)`,
        [id, JSON.stringify(expectedPaths)]);
        await client.query(`insert into esports_events.event_revisions (event_id, game, revision, document, origin, created_at)
          values ($1, $2, 1, $3, 'legacy', $4)`, [id, game, document, timestamp]);
        const draftRevision = isDeepStrictEqual(initialDraft, document) ? 1 : 2;
        if (draftRevision === 2) {
          await client.query(`insert into esports_events.event_revisions (event_id,game,revision,document,origin)
            values($1,$2,2,$3,'legacy')`, [id, game, initialDraft]);
        }
        await client.query(`update esports_events.events set draft_revision=$2, published_revision=$3::integer,
          published_at=$4::timestamptz where id=$1`, [id, draftRevision, isPublished ? 1 : null, isPublished ? timestamp : null]);
        await client.query(`insert into esports_events.news_categories (id, document)
          select item->>'id', item from jsonb_array_elements($1::jsonb) item on conflict (id) do nothing`, [JSON.stringify(newsCategories)]);
        const updates = await client.query(`insert into esports_events.event_updates (id, event_id, game, category_id, published_at, display_order, post)
          select item->>'id', $1, $2, nullif(item#>>'{published,categoryId}', ''), (item->>'publishedAt')::timestamptz, position, item
          from jsonb_array_elements($3::jsonb) with ordinality as posts(item, position)`, [id, game, JSON.stringify(news)]);
        insertedNews = updates.rowCount;
      }

      // A repeat import compares the original publication, even after an editor publishes a later revision.
      const { rows: [baseline] } = await client.query(`select game, document, created_at from esports_events.event_revisions
        where event_id=$1 and revision=1 and origin='legacy'`, [id]);
      const { rows: paths } = await client.query('select path, canonical from esports_events.event_paths where event_id=$1', [id]);
      const { news: storedNews, newsCategories: storedCategories } = await eventNews(client, id);
      if (baseline?.game !== game || baseline.created_at.toISOString() !== timestamp || !isDeepStrictEqual(baseline.document, document) ||
          !isDeepStrictEqual(indexBy(paths, 'path'), indexBy(expectedPaths, 'path')) ||
          !isDeepStrictEqual(storedNews, news) ||
          !isDeepStrictEqual(indexBy(storedCategories, 'id'), indexBy(newsCategories, 'id'))) {
        throw new EventPublicationError('IMPORT_CONFLICT');
      }
      return { insertedEvents: inserted.rowCount, insertedNews };
    });
  }

  async readPublishedPath(path) {
    const result = await this.resolvePublishedPath(path);
    return result?.hidden ? null : result;
  }

  /** @returns {Promise<{id: string, path: string, name: string}[]>} */
  async eventsForArticle(articleId) {
    return this.transaction(async client => (await client.query(`select id, canonical_path as path, document->>'name' as name
      from esports_events.publications where document->'articleLinks' @> $1::jsonb order by published_at desc,id limit 25`,
      [JSON.stringify([{ id: articleId }])])).rows, true);
  }

  async create({ document, canonicalPath, aliases, actor, authorize }) {
    return this.transaction(async client => {
      await client.query('select pg_advisory_xact_lock(hashtext($1))', ['esports-studio-event:' + document.id]);
      await authorize(client);
      const errors = validateCompetition(document);
      if (errors.length) throw new EventPublicationError(errors.join(' '));
      const { rows } = await client.query(
        'insert into esports_events.events(id,game) values ($1,$2) on conflict do nothing returning id', [document.id, document.game]);
      if (!rows.length) throw new EventPublicationError('REVISION_CONFLICT');
      const paths = [canonicalPath, ...aliases];
      const inserted = await client.query(`insert into esports_events.event_paths(path,event_id,canonical)
        select path, $1, position=1 from unnest($2::text[]) with ordinality as routes(path,position)
        on conflict do nothing`, [document.id, paths]);
      if (inserted.rowCount !== paths.length) throw new EventPublicationError('REVISION_CONFLICT');
      await client.query(`insert into esports_events.event_revisions(event_id,game,revision,document,origin,created_by)
        values($1,$2,1,$3,'editor',$4)`, [document.id, document.game, applyCompetitionScoring(document), actor]);
      await client.query('update esports_events.events set draft_revision=1 where id=$1', [document.id]);
      return editorDetail(client, document.id);
    });
  }

  async resolvePublishedPath(path, includeNews = true) {
    return this.transaction(async client => {
      const { rows: [publication] } = await client.query(`select publication.id, publication.game,
          publication.canonical_path as "canonicalPath", publication.revision, publication.published_at as "publishedAt",
          case when route.canonical then publication.document end as document,
          exists(select 1 from esports_events.event_updates item where item.event_id=publication.id) as "hasNews"
        from esports_events.event_paths route
        left join esports_events.publications publication on publication.id=route.event_id
        where route.path=$1`, [path]);
      if (!publication) return null;
      if (!publication.id) return { hidden: true };
      if (!publication.document) return { redirectTo: publication.canonicalPath };
      return { ...publication, ...(includeNews ? await eventNews(client, publication.id) : { news: [], newsCategories: [] }) };
    }, true);
  }

  async readDraft(id) {
    return this.transaction(async client => {
      const { rows: [draft] } = await client.query(`select revision.revision, revision.document, event.published_revision as "publishedRevision"
        from esports_events.events event
        join esports_events.event_revisions revision on revision.event_id=event.id and revision.revision=event.draft_revision
        where event.id=$1 and event.deleted_at is null`, [id]);
      return draft ?? null;
    }, true);
  }

  async saveDraft({ id, expectedRevision, document, actor }) {
    return this.transaction(async client => {
      const { rows: [event] } = await client.query(`select game, draft_revision from esports_events.events
        where id=$1 and deleted_at is null for update`, [id]);
      if (!event || event.draft_revision !== expectedRevision) throw new EventPublicationError('REVISION_CONFLICT');
      const revision = expectedRevision + 1;
      await client.query(`insert into esports_events.event_revisions (event_id, game, revision, document, origin, created_by)
        values ($1, $2, $3, $4, 'editor', $5)`, [id, event.game, revision, document, actor]);
      await client.query('update esports_events.events set draft_revision=$2 where id=$1', [id, revision]);
      return revision;
    });
  }

  async publish({ id, expectedRevision, actor }) {
    if (typeof actor !== 'string' || !actor.trim()) throw new EventPublicationError('ACTOR_REQUIRED');
    return this.transaction(async client => {
      const { rows: [event] } = await client.query(`select draft_revision, published_revision, published_at from esports_events.events
        where id=$1 and deleted_at is null for update`, [id]);
      if (!event || event.draft_revision === null || event.draft_revision !== expectedRevision) {
        throw new EventPublicationError('REVISION_CONFLICT');
      }
      if (event.published_revision === expectedRevision) return { revision: expectedRevision, publishedAt: event.published_at };
      const { rows: [publication] } = await client.query(`update esports_events.events
        set published_revision=$2, published_at=now(), published_by=$3 where id=$1
        returning published_revision as revision, published_at as "publishedAt"`, [id, expectedRevision, actor]);
      return publication;
    });
  }

  /** @param {string[]} games @returns {Promise<import("./competition").CompetitionSummary[]>} */
  async editorEvents(games, includeDeleted = false) {
    return this.transaction(async client => (await client.query(`
      select event.id, event.game, rev.document->>'name' as name, rev.document->>'startsOn' as "startsOn",
        rev.document->>'coverage' as coverage, rev.document->>'status' as status, event.published_revision is not null as published,
        rev.document->>'endsOn' as "endsOn", rev.document->>'organizer' as organizer, rev.document->>'legacyId' as "legacyId",
        rev.document#>>'{media,bannerSrc}' as "bannerSrc", rev.document#>>'{media,bannerCredit}' as "bannerCredit",
        rev.document#>>'{media,logoSrc}' as "logoSrc", true as shared,
        ${sourceCheckTime} as "checkedAt", event.deleted_at as "deletedAt",
        initial.created_at as "createdAt", greatest(rev.created_at, event.published_at) as "updatedAt",
        coalesce(jsonb_array_length(rev.document->'brMatches'),0) + coalesce(jsonb_array_length(rev.document->'series'),0) as "matchCount"
      from esports_events.events event
      join esports_events.event_revisions rev on (rev.event_id,rev.revision)=(event.id,event.draft_revision)
      join esports_events.event_revisions initial on (initial.event_id,initial.revision)=(event.id,1)
      where event.game=any($1::text[]) and ($2::boolean or event.deleted_at is null)
      order by "checkedAt" desc,event.id`, [games, includeDeleted])).rows, true);
  }

  async editorDetail(id, deferStatistics = false, deferHistory = false) {
    return this.transaction(client => editorDetail(client, id, deferStatistics, deferHistory), true);
  }

  /** @param {string} id @param {number | null} [before] @returns {Promise<import('./competition').CompetitionHistory[]>} */
  async editorHistory(id, before = null, limit = 21) {
    return this.transaction(client => editorHistory(client, id, before, limit), true);
  }

  async editorStatistics(id, revision) {
    return this.transaction(async client => (await client.query(`
      select rev.document->'statistics' as statistics, rev.document->'teamStatistics' as "teamStatistics"
      from esports_events.events event
      join esports_events.event_revisions rev on (rev.event_id,rev.revision)=(event.id,event.draft_revision)
      where event.id=$1 and event.deleted_at is null and event.draft_revision=$2`, [id, revision])).rows[0] ?? null, true);
  }

  async editorRevision(id, revision) {
    return this.transaction(async client => (await client.query(`
      select rev.document from esports_events.events event
      join esports_events.event_revisions rev on rev.event_id=event.id
      where event.id=$1 and event.deleted_at is null and rev.revision=$2`, [id, revision])).rows[0]?.document ?? null, true);
  }

  async registeredEvent(id) {
    return this.transaction(async client => (await client.query(
      'select id,game,deleted_at from esports_events.events where id=$1', [id])).rows[0] ?? null, true);
  }

  async trashEvent({ id, expectedRevision, expectedPublishedRevision, restore, actor, authorize }) {
    return this.transaction(async client => {
      await authorize(client);
      const { rows: [event] } = await client.query(`select draft_revision, published_revision, deleted_at
        from esports_events.events where id=$1 for update`, [id]);
      if (!event || event.draft_revision !== expectedRevision || Boolean(event.deleted_at) !== restore ||
          (!restore && event.published_revision !== expectedPublishedRevision)) {
        throw new EventPublicationError('REVISION_CONFLICT');
      }

      const revision = expectedRevision + 1;
      const note = restore ? 'Restored as a draft.' : event.published_revision === null ? '' :
        `Public revision ${event.published_revision} was unpublished.`;
      await client.query(`insert into esports_events.event_revisions(event_id,game,revision,document,origin,created_by)
        select event_id,game,$3,document,'editor',$4 from esports_events.event_revisions where event_id=$1 and revision=$2`,
        [id, expectedRevision, revision, actor]);
      await client.query('insert into esports_events.revision_history(event_id,revision,action,note) values($1,$2,$3,$4)',
        [id, revision, restore ? 'Restored from Deleted events' : 'Moved to Deleted events', note]);
      await client.query(`update esports_events.events set draft_revision=$2,
        deleted_at=case when $3 then null else clock_timestamp() end, published_revision=null, published_at=null, published_by=null
        where id=$1`, [id, revision, restore]);
      return { ok: true, id, revision };
    });
  }

  async purgeEvent({ id, expectedRevision, authorize }) {
    return this.transaction(async client => {
      await client.query("select pg_advisory_xact_lock(hashtext('esports-events:' || $1))", [id]);
      await authorize?.(client);
      const event = (await client.query(
        'select id, draft_revision, deleted_at from esports_events.events where id = $1 for update',
        [id]
      )).rows[0];
      if (!event || !event.deleted_at || event.draft_revision !== expectedRevision) {
        throw new EventPublicationError('REVISION_CONFLICT');
      }
      await client.query(
        `update esports_events.events
         set draft_revision = null, published_revision = null, published_at = null, published_by = null
         where id = $1`,
        [id]
      );
      await client.query('delete from esports_events.event_updates where event_id = $1', [id]);
      await client.query('delete from esports_events.revision_history where event_id = $1', [id]);
      await client.query('delete from esports_events.event_revisions where event_id = $1', [id]);
      await client.query('delete from esports_events.event_paths where event_id = $1', [id]);
      await client.query('delete from esports_events.events where id = $1', [id]);
      await client.query(
        `select case
           when to_regprocedure('esports_studio.purge_legacy_event_mirror(text)') is not null
             then esports_studio.purge_legacy_event_mirror($1)
         end`,
        [id]
      );
      return { ok: true, id };
    });
  }

  /** @returns {Promise<import('./competition').CompetitionScoringPreset[]>} */
  async scoringPresets(game) {
    return this.transaction(async client => (await client.query(`select name,revision,scoring from esports_events.scoring_presets
      where game=$1 order by name_key`, [game])).rows, true);
  }

  /** @returns {Promise<import('./competition').CompetitionScoringPreset>} */
  async saveScoringPreset({ game, name, scoring, expectedRevision, actor, authorize }) {
    return this.transaction(async client => {
      await authorize(client);
      const { rows: [preset] } = expectedRevision === 0 ? await client.query(`insert into esports_events.scoring_presets
        (game,name,scoring,updated_by) values ($1,$2,$3,$4) on conflict do nothing returning name,revision,scoring`, [game, name, scoring, actor]) :
        await client.query(`update esports_events.scoring_presets set revision=revision+1,scoring=$3,updated_at=now(),updated_by=$4
          where game=$1 and name_key=lower($2) and revision=$5 returning name,revision,scoring`, [game, name, scoring, actor, expectedRevision]);
      if (!preset) throw new EventPublicationError('PRESET_CONFLICT');
      return preset;
    });
  }

  /** @returns {Promise<import('./game-display').GameDisplaySettings | null>} */
  async gameDisplay(game) {
    return this.transaction(async client => (await client.query(`select revision,display_name as "displayName",
      win_label as "winLabel",hidden_sections as "hiddenSections" from esports_events.game_display where game=$1`, [game])).rows[0] ?? null, true);
  }

  /** @returns {Promise<import('./game-display').GameDisplaySettings>} */
  async saveGameDisplay({ game, displayName, winLabel, hiddenSections, expectedRevision, actor, authorize }) {
    return this.transaction(async client => {
      await authorize(client);
      const fields = `revision,display_name as "displayName",win_label as "winLabel",hidden_sections as "hiddenSections"`;
      const values = [game, displayName, winLabel, hiddenSections, actor];
      const { rows: [settings] } = expectedRevision === 0 ? await client.query(`insert into esports_events.game_display
        (game,display_name,win_label,hidden_sections,updated_by) values ($1,$2,$3,$4,$5) on conflict do nothing returning ${fields}`, values) :
        await client.query(`update esports_events.game_display set revision=revision+1,display_name=$2,win_label=$3,hidden_sections=$4,updated_by=$5,updated_at=now()
          where game=$1 and revision=$6 returning ${fields}`, [...values, expectedRevision]);
      if (!settings) throw new EventPublicationError('DISPLAY_CONFLICT');
      return settings;
    });
  }

  /** @returns {Promise<{id: string, document: import("./competition").Competition | null, publishedAt: Date, canonicalPath: string | null, teamCount: number | null}[]>} */
  async publicationRows(game, summaries, feedOnly = false, includePodium = false) {
    return this.transaction(async client => (await client.query(`
      select event.id,event.game,publication.published_at as "publishedAt",publication.canonical_path as "canonicalPath",
        case when $2 and jsonb_typeof(publication.document->'teams') = 'array'
          then jsonb_array_length(publication.document->'teams') end as "teamCount",
        case when $3 and (
            coalesce(publication.document#>>'{lifecycle,editorStatus,status}',
              publication.document#>>'{lifecycle,sourceState}',publication.document->>'status') = 'cancelled'
            or (coalesce(publication.document#>>'{lifecycle,editorStatus,status}',
              publication.document#>>'{lifecycle,sourceState}',publication.document->>'status') = 'completed'
              and not (publication.document#>>'{liveFeed,enabled}' = 'true'
                and nullif(publication.document#>>'{liveFeed,completedUntil}', '') is not null))
          ) then null
          when $3 then publication.document - '{statistics,teamStatistics,evidence,podium,awards}'::text[]
          when $2 and $4 then publication.document - '{series,brMatches,statistics,teamStatistics,matchStandings,fixtures,evidence}'::text[]
          when $2 then publication.document - '{teams,series,brMatches,standings,statistics,teamStatistics,matchStandings,fixtures,stages,evidence,podium}'::text[]
          else publication.document end as document
      from esports_events.events event left join esports_events.publications publication on publication.id=event.id
      where ($1::text is null or event.game=$1)
      order by publication.published_at desc nulls last,event.id`, [game ?? null, summaries, feedOnly, includePodium])).rows, true);
  }

  /** @returns {Promise<Pick<import("./competition").Competition, "status" | "media" | "awards" | "podium">[]>} */
  async publishedMediaDocuments() {
    return this.transaction(async client => (await client.query(`
      select document->>'status' as status, document->'media' as media,
        coalesce(document->'awards', '[]'::jsonb) as awards, document->'podium' as podium
      from esports_events.publications
      where document ?| array['media','awards','podium']`)).rows, true);
  }

  /** @returns {Promise<{id: string, game: string}[]>} */
  async draftMediaEvents(src) {
    return this.transaction(async client => (await client.query(`
      select event.id,event.game from esports_events.events event
      join esports_events.event_revisions revision on revision.event_id=event.id and revision.revision=event.draft_revision
      where event.deleted_at is null and jsonb_path_exists(
        jsonb_build_array(revision.document->'media', revision.document->'awards', revision.document->'podium'),
        '$.** ? (@ == $src)', jsonb_build_object('src', $1::text)
      )`, [src])).rows, true);
  }

  async edit({ id, game, expectedRevision, reviewedPublishedRevision = undefined, action, document, media, historyId, actor, authorize, deferStatistics = false, deferHistory = false }) {
    return this.transaction(async client => {
      await authorize(client);
      const { rows: [event] } = await client.query(`
        select draft_revision, published_revision from esports_events.events
        where id=$1 and game=$2 and deleted_at is null for update`, [id, game]);
      if (!event || event.draft_revision !== expectedRevision || action === 'publish' &&
        reviewedPublishedRevision !== undefined && event.published_revision !== reviewedPublishedRevision)
        throw new EventPublicationError('REVISION_CONFLICT');
      const { rows: [current] } = await client.query(`
        select revision.document as draft, baseline.document->'sources' as "historicalSources"
        from esports_events.event_revisions revision
        join esports_events.event_revisions baseline on baseline.event_id=revision.event_id and baseline.revision=1
        where revision.event_id=$1 and revision.revision=$2`, [id, expectedRevision]);

      if (action === 'restore') {
        const { rows: [row] } = await client.query(
          'select document from esports_events.event_revisions where event_id=$1 and revision=$2', [id, historyId]);
        if (!row) throw new EventPublicationError('Choose a recorded event revision.');
        document = row.document;
      }
      if (action === 'media') document = { ...current.draft, media };
      if (action === 'unpublish') document = current.draft;
      if (!document || document.id !== id || document.game !== game) throw new EventPublicationError('The event identity does not match.');
      if (deferStatistics && (action === 'save' || action === 'publish')) {
        document = { ...document };
        for (const key of ['statistics', 'teamStatistics']) {
          if (!Object.hasOwn(document, key) && Object.hasOwn(current.draft, key)) document[key] = current.draft[key];
        }
      }
      if (action !== 'unpublish') {
        const archived = (Array.isArray(document.sources) ? document.sources : []).filter(source => source && !allowedSource(source.url, game));
        const historicalSources = current.historicalSources ?? [];
        if (archived.length) {
          const { rows } = await client.query(`select distinct source.value as source from esports_events.event_revisions rev
            cross join lateral jsonb_array_elements(rev.document->'sources') source(value)
            where rev.event_id=$1 and rev.origin='legacy' and $2::jsonb @> jsonb_build_array(source.value)`, [id, JSON.stringify(archived)]);
          historicalSources.push(...rows.map(row => row.source));
        }
        const errors = validateCompetition(document, { historicalSources });
        if (errors.length) throw new EventPublicationError(errors.join(' '));
        document = applyCompetitionScoring(document);
      }
      if (action === 'publish') {
        const issues = competitionPublishIssues(document);
        if (issues.length) throw new EventPublicationError(issues.map(issue => issue.message).join(' '));
      }

      const changed = !isDeepStrictEqual(document, current.draft);
      const revision = expectedRevision + (changed || action === 'unpublish' && event.published_revision !== null ? 1 : 0);
      if (revision !== expectedRevision) {
        await client.query(`
          insert into esports_events.event_revisions(event_id,game,revision,document,origin,created_by)
          values($1,$2,$3,$4,'editor',$5)`, [id, game, revision, document, actor]);
        await client.query('update esports_events.events set draft_revision=$2 where id=$1', [id, revision]);
      }
      if (action === 'publish' && event.published_revision !== revision) {
        await client.query(`update esports_events.events
          set published_revision=$2,published_at=now(),published_by=$3 where id=$1`, [id, revision, actor]);
      } else if (action === 'unpublish' && event.published_revision !== null) {
        await client.query(`update esports_events.events
          set published_revision=null,published_at=null,published_by=null where id=$1`, [id]);
      }
      if (action === 'publish' && (document.status === 'completed' || document.status === 'cancelled')) {
        const targetPath = (await client.query(
          `select path, canonical from esports_events.event_paths
           where event_id = $1 and path like $2 limit 1`,
          [id, `/esports/%/events/${id}`]
        )).rows[0];
        if (targetPath && !targetPath.canonical) {
          await client.query(
            `update esports_events.event_paths set canonical = false
             where event_id = $1 and canonical = true and path <> $2`,
            [id, targetPath.path]
          );
          await client.query(
            `update esports_events.event_paths set canonical = true
             where event_id = $1 and path = $2`,
            [id, targetPath.path]
          );
        }
      }
      return editorDetail(client, id, deferStatistics, deferHistory);
    });
  }
}

const sourceCheckTime = `coalesce(
  (select max(source->>'checkedAt') from jsonb_array_elements(rev.document->'sources') source),
  to_jsonb(rev.created_at)#>>'{}')`;

async function editorDetail(client, id, deferStatistics = false, deferHistory = false) {
  const { rows: [record] } = await client.query(`
    select event.id,event.game,rev.revision,
      case when $2::boolean then rev.document - 'statistics' - 'teamStatistics' else rev.document end as draft,
      event.published_revision is not null as published,
      event.published_revision as "publishedRevision",
      ${sourceCheckTime} as "checkedAt"
    from esports_events.events event join esports_events.event_revisions rev
      on (rev.event_id,rev.revision)=(event.id,event.draft_revision)
    where event.id=$1 and event.deleted_at is null`, [id, deferStatistics]);
  if (!record) return null;
  const history = deferHistory ? [] : await editorHistory(client, id);
  return { record: { ...record, shared: true, ...(deferStatistics ? { statisticsDeferred: true } : {}) }, history, ...await eventNews(client, id) };
}

async function editorHistory(client, id, before = null, limit = 40) {
  const { rows: [row] } = await client.query("select to_regclass('esports_events.revision_history') is not null as available");
  const action = `case when rev.revision=event.published_revision then 'Published revision' when rev.origin='legacy' then 'Imported' else 'Draft revision' end`;
  return (await client.query(`select rev.revision as id,rev.created_at as at,rev.created_by as actor,
      ${row.available ? `coalesce(source.action, ${action}) as action, source.note` : `${action} as action`}
    from esports_events.event_revisions rev join esports_events.events event on event.id=rev.event_id
    ${row.available ? 'left join esports_events.revision_history source using (event_id, revision)' : ''}
    where rev.event_id=$1 and event.deleted_at is null and ($2::integer is null or rev.revision<$2)
    order by rev.revision desc limit $3`, [id, before, limit])).rows;
}

function indexBy(rows, key) {
  return new Map(rows.map(row => [row[key], row]));
}

async function eventNews(client, id) {
  const { rows: posts } = await client.query(`select entry.post, category.document as category
    from esports_events.event_updates entry
    left join esports_events.news_categories category on category.id=entry.category_id
    where entry.event_id=$1 order by entry.display_order`, [id]);
  const categories = posts.map(row => row.category).filter(Boolean);
  return { news: posts.map(row => row.post), newsCategories: [...indexBy(categories, 'id').values()] };
}
