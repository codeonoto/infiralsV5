// Keep the five-second freshness window, but transfer a snapshot again only
// when PostgreSQL reports a different content fingerprint.
export function versionedSnapshot(cache,key,load,{now=Date.now,ttl=5000}={}) {
  const previous=cache.get(key);
  if(previous&&previous.expires>now())return previous.promise;
  const entry={expires:Infinity,version:previous?.version,value:previous?.value};
  cache.set(key,entry);
  entry.promise=Promise.resolve().then(()=>load(previous?.version??null)).then(row=>{
    const value=row.snapshot??(row.version===previous?.version?previous?.value:undefined);
    if(value===undefined||value===null)throw Error('PUBLIC_SNAPSHOT_MISSING');
    entry.version=row.version;entry.value=value;entry.expires=now()+ttl;
    return value;
  }).catch(error=>{if(cache.get(key)===entry)cache.delete(key);throw error;});
  return entry.promise;
}

export function invalidateSnapshots(cache,key) {
  cache.delete(key);
  for(const name of cache.keys())if(name.startsWith(key+':live:'))cache.delete(name);
}
