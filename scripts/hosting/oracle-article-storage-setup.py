"""Owner-authorized, additive article DB/media seed. Never deploys the website."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import urllib.request
import urllib.error
import uuid

def sql(text):
    result = subprocess.run(['docker','exec','-i','supabase-db','psql','-U','supabase_admin','-d','postgres','-XqAt','-v','ON_ERROR_STOP=1'],input=text,text=True,capture_output=True,timeout=120)
    if result.returncode:
        raise ValueError('ARTICLE_SQL_FAILED')
    return result.stdout.strip()

def setup(root):
    if os.geteuid() != 0:
        raise ValueError('ARTICLE_SETUP_REQUIRES_ROOT')
    manifest=json.loads((root/'manifest.json').read_text());raw=(root/'workspace.json').read_bytes();document=json.loads(raw)
    if hashlib.sha256(raw).hexdigest()!=manifest['workspaceSha256'] or len(document['published'])!=len(manifest['published']):
        raise ValueError('ARTICLE_BUNDLE_INVALID')
    if len({r['path'] for r in document['published']})!=len(document['published']):
        raise ValueError('ARTICLE_URL_CONFLICT')
    config_path=Path('/etc/infirals/production.json');config=json.loads(config_path.read_text());key=config['SUPABASE_SECRET_KEY']
    exists=sql("select exists(select 1 from pg_namespace where nspname='article_room');")
    if exists=='f':
        sql((root/'article_room.sql').read_text())
    for image in manifest['images']:
        name=image['name']
        if '/' in name or '..' in name or name.split('.')[0]!=image['sha256']:
            raise ValueError('ARTICLE_IMAGE_NAME_INVALID')
        data=(root/'media'/name).read_bytes()
        if len(data)!=image['bytes'] or hashlib.sha256(data).hexdigest()!=image['sha256']:
            raise ValueError('ARTICLE_IMAGE_HASH_MISMATCH')
        url='http://127.0.0.1:18000/storage/v1/object/article-media/'+name
        headers={'Authorization':'Bearer '+key,'apikey':key,'Content-Type':'image/'+name.split('.')[-1],'x-upsert':'false'}
        try:
            with urllib.request.urlopen(urllib.request.Request(url,data=data,headers=headers,method='POST'),timeout=30) as response:
                if response.status not in (200,201):raise ValueError('ARTICLE_IMAGE_UPLOAD_FAILED')
        except urllib.error.HTTPError:
            with urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=30) as response:
                if hashlib.sha256(response.read(16*1024*1024)).hexdigest()!=image['sha256']:raise ValueError('ARTICLE_EXISTING_IMAGE_CONFLICT')
    tag='$article_'+uuid.uuid4().hex+'$';payload=raw.decode();fingerprint=manifest['sourceFingerprint']
    if tag in payload or len(fingerprint)!=64 or any(c not in '0123456789abcdef' for c in fingerprint):
        raise ValueError('ARTICLE_SEED_INVALID')
    statement="""
begin;
select pg_advisory_xact_lock(hashtextextended('infirals.article-room.seed',0));
create temporary table article_seed(document jsonb,fingerprint text) on commit drop;
insert into article_seed values(__DATA__,'__FINGERPRINT__');
do $seed$ declare source jsonb; expected text; previous text; current_revision integer; begin
 select document,fingerprint into source,expected from article_seed;
 select migration_fingerprint,revision into previous,current_revision from article_room.settings where id=1 for update;
 if previous=expected then return; end if;
 if previous is not null or current_revision<>0 or exists(select 1 from article_room.articles) then raise exception 'ARTICLE_DATABASE_ALREADY_USED'; end if;
 insert into article_room.articles(id,draft,published)
 select a->>'id',a,(select p from jsonb_array_elements(source->'published') p where p->'article'->>'id'=a->>'id') from jsonb_array_elements(source->'articles') a;
 update article_room.settings set revision=1,topics=source->'topics',authors=source->'authors',migration_fingerprint=expected where id=1;
 insert into article_room.audit(revision,action) values(1,'legacy-migration');
end $seed$;
commit;
""".replace('__DATA__',tag+payload+tag).replace('__FINGERPRINT__',fingerprint)
    sql(statement)
    backup=Path('/var/backups/infirals/article-storage-20261029');backup.mkdir(mode=0o700,parents=True,exist_ok=True)
    before=backup/'production.before.json'
    if not before.exists():shutil.copy2(config_path,before)
    config['ARTICLE_DATABASE_URL']=config['ESPORTS_STUDIO_DATABASE_URL']
    if config.get('ESPORTS_STUDIO_DATABASE_CA_PEM'):config['ARTICLE_DATABASE_CA_PEM']=config['ESPORTS_STUDIO_DATABASE_CA_PEM']
    temporary=config_path.with_suffix('.article-pending');info=config_path.stat()
    with open(temporary,'x') as stream:json.dump(config,stream)
    os.chmod(temporary,info.st_mode & 0o777);os.chown(temporary,info.st_uid,info.st_gid);os.replace(temporary,config_path)
    counts=json.loads(sql("select json_build_object('articles',(select count(*) from article_room.articles),'published',(select count(*) from article_room.articles where published is not null),'draftOnly',(select count(*) from article_room.articles where published is null),'images',(select count(*) from storage.objects where bucket_id='article-media'),'revision',(select revision from article_room.settings where id=1));"))
    return {'ok':True,**counts,'databaseConfigured':True,'privateBucket':True,'websiteDeployed':False,'servicesRestarted':False,'sourceFingerprint':fingerprint}

if __name__=='__main__':
    try:print(json.dumps(setup(Path(sys.argv[1]).resolve())))
    except Exception as error:
        message=str(error)
        print(json.dumps({'ok':False,'code':message if message.startswith('ARTICLE_') and len(message)<100 else 'ARTICLE_SETUP_FAILED','rawDetailsWithheld':True}),file=sys.stderr)
        raise SystemExit(1)
