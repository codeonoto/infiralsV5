import assets from '../../content/profile-flag-assets.json' with {type:'json'};
const supported=new Set(assets);
const subdivisions=new Map([
 ['\u{1f3f4}\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}','gb-eng'],
 ['\u{1f3f4}\u{e0067}\u{e0062}\u{e0073}\u{e0063}\u{e0074}\u{e007f}','gb-sct'],
 ['\u{1f3f4}\u{e0067}\u{e0062}\u{e0077}\u{e006c}\u{e0073}\u{e007f}','gb-wls'],
]);

/** Only actual Unicode flag sequences become local images; literal IN stays text. */
export function profileTextParts(text) {
 const result=[];let cursor=0;
 for(const match of text.matchAll(/\p{Regional_Indicator}{2}\uFE0F?|\u{1f3f4}[\u{e0061}-\u{e007a}]+\u{e007f}/gu)){
  const emoji=match[0];
  const key=subdivisions.get(emoji)??Array.from(emoji.replace(/\uFE0F/g,'')).map(char=>String.fromCharCode(char.codePointAt(0)-0x1f1e6+97)).join('');
  if(!supported.has(key))continue;
  if(match.index>cursor)result.push({text:text.slice(cursor,match.index)});
  result.push({text:emoji,flag:key});cursor=match.index+emoji.length;
 }
 if(cursor<text.length)result.push({text:text.slice(cursor)});
 return result;
}
