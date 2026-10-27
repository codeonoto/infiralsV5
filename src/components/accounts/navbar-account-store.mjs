// Tab-memory only: no persistent identity cache and no private profile DTO.
export function createNavbarAccountStore(load,{now=Date.now,ttl=30000,equal=Object.is}={}) {
  let value,updatedAt=0,pending=null,generation=0;
  const listeners=new Set();
  const notify=()=>listeners.forEach(listener=>listener());
  return {
    getSnapshot:()=>value,
    getGeneration:()=>generation,
    getSnapshotOrInitial:initial=>value===undefined&&generation===0?initial:value,
    seed(initial){if(initial!==undefined&&value===undefined&&generation===0){value=initial;notify();}},
    subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
    clear(next){generation++;value=next;updatedAt=0;pending=null;notify();},
    refresh(force=false){
      if(pending)return pending;
      if(!force&&value!==undefined&&now()-updatedAt<ttl)return Promise.resolve(value);
      const current=generation;
      const request=Promise.resolve().then(load).then(next=>{
        if(current===generation){if(!equal(value,next))value=next;updatedAt=now();notify();}
        return value;
      }).finally(()=>{if(pending===request)pending=null;});
      pending=request;return request;
    },
  };
}
