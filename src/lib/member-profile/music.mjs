// Keep the existing persisted `spotify` slot compatible with saved profiles.
export function validMusic(value) {
  if (!value || typeof value.id !== 'string') return false;
  if (['jiosaavn_track','jiosaavn_playlist'].includes(value.kind)) return /^[A-Za-z0-9_-]{3,64}$/.test(value.id);
  if (['audius_track','audius_playlist'].includes(value.kind)) return /^[A-Za-z0-9]{3,32}$/.test(value.id);
  if (value.kind === 'soundcloud_track') return /^[A-Za-z0-9_-]{1,100}\/[A-Za-z0-9_-]{1,200}$/.test(value.id);
  if (value.kind === 'soundcloud_playlist') return /^[A-Za-z0-9_-]{1,100}\/sets\/[A-Za-z0-9_-]{1,200}$/.test(value.id);
  if (value.kind === 'youtube_video') return /^[A-Za-z0-9_-]{11}$/.test(value.id);
  if (value.kind === 'youtube_playlist') return /^(?:PL|OLAK5uy_|UU|LL|FL)[A-Za-z0-9_-]{8,126}$/.test(value.id);
  return ['track','playlist'].includes(value.kind) && /^[A-Za-z0-9]{22}$/.test(value.id);
}

export function musicURL(value) {
  if (!validMusic(value)) return '';
  if (value.kind.startsWith('jiosaavn_')) return `jiosaavn:${value.kind.slice(9)}:${value.id}`;
  if (value.kind.startsWith('audius_')) return `audius:${value.kind.slice(7)}:${value.id}`;
  if (value.kind.startsWith('soundcloud_')) return `https://soundcloud.com/${value.id}`;
  if (value.kind === 'youtube_video') return `https://www.youtube.com/watch?v=${value.id}`;
  if (value.kind === 'youtube_playlist') return `https://www.youtube.com/playlist?list=${value.id}`;
  return `https://open.spotify.com/${value.kind}/${value.id}`;
}

export function musicReference(input) {
  const jiosaavn=/^jiosaavn:(track|playlist):([A-Za-z0-9_-]{3,64})$/.exec(input.trim());
  if (jiosaavn) return {kind:`jiosaavn_${jiosaavn[1]}`,id:jiosaavn[2],url:input.trim()};
  const audius=/^audius:(track|playlist):([A-Za-z0-9]{3,32})$/.exec(input.trim());
  if (audius) return {kind:`audius_${audius[1]}`,id:audius[2],url:input.trim()};
  try {
    const url = new URL(input.trim());
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
    if (['soundcloud.com','www.soundcloud.com','m.soundcloud.com'].includes(url.hostname)) {
      const id=url.pathname.replace(/^\//,'').replace(/\/$/,'');
      const value={kind:id.split('/').length===3?'soundcloud_playlist':'soundcloud_track',id};
      return validMusic(value)?{...value,url:musicURL(value)}:null;
    }
    if (url.hostname === 'open.spotify.com') {
      const match = /^\/(track|playlist)\/([A-Za-z0-9]{22})\/?$/.exec(url.pathname);
      if (!match) return null;
      const value = {kind:match[1],id:match[2]};
      return {...value,url:musicURL(value)};
    }
    if (!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(url.hostname)) return null;
    let value;
    if (url.hostname === 'youtu.be') value = {kind:'youtube_video',id:url.pathname.slice(1)};
    else if (url.pathname === '/playlist' || url.pathname === '/playlist/') value = {kind:'youtube_playlist',id:url.searchParams.get('list')};
    else if (url.pathname === '/watch') value = {kind:'youtube_video',id:url.searchParams.get('v')};
    else return null;
    return validMusic(value) ? {...value,url:musicURL(value)} : null;
  } catch { return null; }
}
