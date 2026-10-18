// P2 metadata snapshot only: never creates member libraries or activity.
import fs from 'node:fs';
import {gameRankNames} from '../src/lib/member-profile/game-rank-system.mjs';
const root = new URL('../', import.meta.url);
const gallery = JSON.parse(fs.readFileSync(new URL('src/content/profile-characters.json', root)));
const imported = JSON.parse(fs.readFileSync(new URL('src/content/profile-game-catalog.json', root)));
const base = [
  {id:'valorant',name:'VALORANT',provider:'riot',category:'FPS',rankSystem:'valorant'},
  {id:'cyberpunk',name:'Cyberpunk 2077',provider:'steam',category:'AAA'},
  {id:'elden',name:'Elden Ring',provider:'steam',category:'Souls'},
  {id:'rdr',name:'Red Dead Redemption 2',provider:'steam',category:'AAA'},
  {id:'hades',name:'Hades',provider:'steam',category:'Arcade'},
];
const quote = s => "'" + String(s).replaceAll("'", "''") + "'";
const data = '-- Generated from approved P1 gallery/catalog and rank lists; no member/sample records.\n'
  + 'insert into member_profile.gallery(id,asset_path) values\n'
  + gallery.map(g => `(${quote(g.id)},${quote(g.src)})`).join(',\n') + ';\n'
  + 'insert into member_profile.catalog(game_id,provider,title,category,ranks) values\n'
  + [...base,...imported].map(g => {
    const options = g.category === 'FPS' ? gameRankNames(g) : [];
    return `(${quote(g.id)},${quote(g.provider)},${quote(g.name)},${quote(g.category)},array[${options.map(quote).join(',')}]::text[])`;
  }).join(',\n') + ';\n';
const target = new URL('supabase/migrations/20261014032728_member_profile_p2.sql',root);
const sql = fs.readFileSync(target,'utf8');
const marker = '-- BEGIN APPROVED METADATA SNAPSHOT';
const finish = '-- END APPROVED METADATA SNAPSHOT';
const block = `${marker}\n${data}${finish}\n`;
fs.writeFileSync(target, sql.includes(marker)
  ? sql.slice(0,sql.indexOf(marker)) + block + sql.slice(sql.indexOf(finish)+finish.length+1)
  : sql.replace('commit;', block+'commit;'));
console.log(`Snapshot: ${gallery.length} gallery entries, ${base.length+imported.length} catalog titles; zero member seeds.`);
