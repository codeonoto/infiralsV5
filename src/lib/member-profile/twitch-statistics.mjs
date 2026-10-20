import 'server-only';

// Only public totals leave this module. App credentials/tokens stay in server memory.
export function createTwitchStatistics({fetcher=fetch,configuration=()=>({clientId:process.env.PROFILE_CONNECT_TWITCH_CLIENT_ID,clientSecret:process.env.PROFILE_CONNECT_TWITCH_CLIENT_SECRET}),now=Date.now}={}) {
  const values=new Map(),inflight=new Map();
  let token=null,tokenRequest=null;
  async function appToken(config) {
    if(token?.clientId===config.clientId&&token.expires>now())return token.value;
    if(tokenRequest)return tokenRequest;
    tokenRequest=(async()=>{
      const response=await fetcher('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,grant_type:'client_credentials'}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000)});
      if(!response.ok)throw Error('Unavailable');
      const body=await response.json();
      if(typeof body.access_token!=='string'||!body.access_token||!Number.isFinite(body.expires_in)||body.expires_in<=60)throw Error('Unavailable');
      token={clientId:config.clientId,value:body.access_token,expires:now()+(body.expires_in-60)*1000};
      return token.value;
    })();
    try{return await tokenRequest;}finally{tokenRequest=null;}
  }
  return async function twitchStatistics(url) {
    const login=/^https:\/\/(?:www\.)?twitch\.tv\/([A-Za-z0-9_]{3,25})\/?$/.exec(url??'')?.[1]?.toLowerCase();
    const config=configuration();
    if(!login||!config.clientId||!config.clientSecret)return {};
    const key=config.clientId+':'+login,cached=values.get(key);
    if(cached&&cached.expires>now())return cached.value;
    if(inflight.has(key))return inflight.get(key);
    const work=(async()=>{
      let value={},success=false;
      try {
        const headers={'Client-Id':config.clientId,Authorization:'Bearer '+await appToken(config)};
        async function read(target) {
          const response=await fetcher(target,{headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000)});
          if(response.status===401)token=null;
          if(!response.ok)throw Error('Unavailable');
          return response.json();
        }
        const user=(await read('https://api.twitch.tv/helix/users?login='+encodeURIComponent(login))).data?.find(item=>item.login?.toLowerCase()===login);
        if(!user||!/^\d+$/.test(user.id))throw Error('Unavailable');
        const result=await read('https://api.twitch.tv/helix/channels/followers?broadcaster_id='+encodeURIComponent(user.id)+'&first=1');
        if(!Number.isSafeInteger(result.total)||result.total<0)throw Error('Unavailable');
        value={count:result.total,statisticsUpdatedAt:new Date(now()).toISOString()};success=true;
      }catch{/* Provider outages stay unavailable, never a fabricated zero. */}
      if(values.size>=256)values.delete(values.keys().next().value);
      values.set(key,{value,expires:now()+(success?60000:15000)});
      return value;
    })();
    inflight.set(key,work);
    try{return await work;}finally{inflight.delete(key);}
  };
}

export const twitchStatistics=createTwitchStatistics();
