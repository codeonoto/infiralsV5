import fs from 'node:fs/promises';
import { routeBranches } from './workflow-routing.mjs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as P from '@phosphor-icons/react/dist/ssr';
import * as B from '@fortawesome/free-brands-svg-icons';

const out='docs/accounts/figma-uml';
const W=7920,H=6511,ink='#30372a';
const nodes=new Map(),cards=[],edges=[],specs=[];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const text=(s,x,y,size=20,weight=400,color=ink)=>`<text x="${x}" y="${y}" font-family="Poppins,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(s)}</text>`;
function icon(name,x,y,size=36){const brand=B[name];if(brand){const[w,h,,,paths]=brand.icon;return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${w} ${h}">${(Array.isArray(paths)?paths:[paths]).map(d=>`<path d="${d}" fill="${name==='faDiscord'?'#5865f2':name==='faSpotify'?'#1db954':ink}"/>`).join('')}</svg>`;}const Component=P[name];if(!Component)throw Error(name);return renderToStaticMarkup(React.createElement(Component,{size,weight:'regular',color:ink})).replace('<svg',`<svg x="${x}" y="${y}"`);}
function lines(s,max=47){const result=[];for(const para of s.split('\n')){let line='';for(const word of para.split(' ')){if((line+' '+word).trim().length>max&&line){result.push(line);line=word;}else line=(line+' '+word).trim();}if(line)result.push(line);}return result;}
function node(id,title,body,x,y,ic='UserCircle',status='PLANNED',w=560){x*=1.8;y*=1.7;const ls=lines(body,Math.floor((w-48)/10));const h=Math.max(155,86+ls.length*25);nodes.set(id,{x,y,w,h});const color=status==='LOCAL AUTH'?'#327950':status==='P1 DESIGN'?'#557ba4':status==='GUARD'?'#a25549':'#987328';cards.push(`<g id="${esc(id)}"><rect x="${x+3}" y="${y+6}" width="${w}" height="${h}" rx="28" fill="#655a3610"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="url(#glass)" stroke="#ffffff" stroke-width="2"/><rect x="${x+18}" y="${y+18}" width="52" height="52" rx="16" fill="#fffdf580"/>${icon(ic,x+26,y+26)}${text(title,x+85,y+45,24,500)}${text(status,x+85,y+67,12,600,color)}${ls.map((line,i)=>text(line,x+24,y+100+i*25,19)).join('')}</g>`);}
function decision(id,title,x,y){x*=1.8;y*=1.7;const w=340,h=140;nodes.set(id,{x,y,w,h});cards.push(`<g id="${id}"><path d="M ${x+w/2} ${y} L ${x+w} ${y+h/2} L ${x+w/2} ${y+h} L ${x} ${y+h/2} Z" fill="#f4df9e" stroke="#ffffff" stroke-width="2"/>${lines(title,23).map((line,i)=>`<text x="${x+w/2}" y="${y+61+i*25}" text-anchor="middle" font-family="Poppins,Arial,sans-serif" font-size="20" font-weight="500" fill="${ink}">${esc(line)}</text>`).join('')}</g>`);}
function edge(from,to,label='',side='down'){specs.push({from,to,label,side});}
const A=120,BX=980,C=1840,D=2700,E=3560;
node('owner','USER 1 · Main member','Your account, profile draft, library and private preferences.',A,230,'UserCircle','P1 DESIGN');
node('friend','USER 2 · Friend / visitor','Visit User 1. Signed out is allowed; friendship actions require a session.',E,230,'UsersThree','P1 DESIGN');
node('login','Choose sign-in route','Username/email + password or email code. Google and Discord OAuth.',BX,450,'SignIn','LOCAL AUTH');
node('google','Google','Provider consent → Supabase Auth → PKCE callback.',A,650,'faGoogle','LOCAL AUTH');
node('discord','Discord','Provider consent → Supabase Auth → PKCE callback.',720,650,'faDiscord','LOCAL AUTH');
node('email','Email / username','/auth/email validates input. Username resolution stays server-only.',1320,650,'Envelope','LOCAL AUTH');
node('auth','Supabase Auth + session','Password/code verification, CAPTCHA, session refresh and callback exchange.',2040,650,'Key','LOCAL AUTH');
decision('validSession','Session valid?',D,670);
node('authError','Retry sign-in','Expired code, cancelled OAuth or invalid credentials. Show a safe error; never expose resolved email.',D,880,'WarningCircle','GUARD');
node('otp','Email delivery + OTP','Resend SMTP → inbox → user enters code. Code validity checked by Auth.',1320,870,'EnvelopeOpen','LOCAL AUTH');
decision('onboardGate','Onboarding complete?',BX,1040);
node('onboard','Private account setup','Choose unique username, accept policies, optional news preference. Save with authenticated RPC.',A,1040,'IdentificationCard','LOCAL AUTH');
node('account','Private account dashboard','Only your stable member ID may read owner data. Never use mutable username as ownership.',2040,1040,'LockSimple','LOCAL AUTH');
node('entry','Visitor route · /u/username','Canonical username lookup. No alias for old names. First successful profile Save enables Overview.',E,650,'Globe','PLANNED');
decision('exists','Available profile?',E,1050);
node('unavailable','Profile unavailable','Unknown, uninitialized or blocked member. A service outage is a separate retryable error.',E,1260,'UserCircleMinus','GUARD');

node('dashboard','Owner profile workspace','Overview renders your live draft. Internal tabs retain changes; exit asks Stay / Discard.',A,1310,'SquaresFour','P1 DESIGN');
node('identity','Identity + private details','Required Display name + private DOB. First/Last name private. Bio/pronouns/location optional.',A,1530,'IdentificationCard','P1 DESIGN');
node('appearance','Photo + character + theme','Square photo/crop/initials; gallery or custom art; two-colour gradient; Light/Dark.',A,1750,'ImageSquare','P1 DESIGN');
node('library','My Games · separate save','Add/edit/remove, manual hours/rank/completion. Favourite display selects max six existing games.',A,1970,'GameController','P1 DESIGN');
node('media','Media processing boundary','Validate size/signature/decode. Strip metadata. Private staging; keep old image until Save succeeds.',BX,1750,'UploadSimple','PLANNED');
node('save','One Save profile / Cancel','Identity, appearance, connections, six favourite slots and Spotify share a profile draft.',BX,1530,'FloppyDisk','P1 DESIGN');
decision('saveGate','Valid + authorized + current revision?',C,1540);
node('saveError','Save failed · draft retained','Field error, expired session, stale revision, invalid media or rate limit. Public snapshot stays unchanged.',C,1760,'WarningCircle','GUARD');
node('privateDB','Private owner data','Atomic transaction with expectedRevision and requestKey receipt. Retries cannot duplicate work.',D,1530,'Database','PLANNED');
node('publicDTO','Sanitized public projection','Only saved Overview fields. Exclude DOB, private names, email, tokens, login methods and billing.',D,1760,'ShieldCheck','PLANNED');
node('visitor','Saved visitor Overview','Same saved appearance, socials/gaming, six favourites, Spotify and manual library stats. No dashboard rails/footer.',E,1760,'Eye','P1 DESIGN');
node('links','Socials, gaming + Spotify','Nine social / five gaming provider choices. Manual links unverified. One Spotify track/playlist + official player.',BX,1970,'faSpotify','P1 DESIGN');
decision('providerGate','Provider verification supported?',C,2190);
node('manual','Manual / unavailable','Keep the link unverified. Never treat a connected login as proof of an arbitrary typed URL.',BX,2190,'LinkSimple','GUARD');
node('proof','Server-owned ownership proof','Provider authorization + stable external ID. Green badge proves account ownership, not game statistics.',D,2180,'SealCheck','PLANNED');
node('proofErrors','Edit / disconnect / collision','Edit identity → reverify. Disconnect keeps text. One external account per member; collision never auto-merges.',D,2420,'ShieldWarning','GUARD');
node('rename','Rename username · separate action','One successful change per 90 elapsed days. Update login + canonical visitor URL together.',BX,2420,'PencilSimple','P1 DESIGN');
decision('renameGate','Cooldown + uniqueness + reservation OK?',C,2430);
node('reserved','Stable owner, new canonical name','Old login/link rejected. Old name reserved to original owner; owner may reclaim after cooldown.',C,2660,'Fingerprint','PLANNED');

node('addFriend','Add friend / share / download','Add friend depends on relationship. Share current saved URL. Download remains Coming soon.',E,1990,'UserPlus','P1 DESIGN');
decision('signedIn','User 2 logged in?',E,2220);
node('returnLogin','Login → return → confirm','Signed-out click does not send silently. Return to the same profile, then explicitly send.',E,2440,'SignIn','PLANNED');
decision('relation','Relationship state?',D,1990);
node('outgoing','None → outgoing request','Persist one pending request. User 2 sees Request sent + Cancel. Prevent duplicate/racing sends.',C,1990,'PaperPlaneTilt','PLANNED');
node('existing','Friends / self / incoming','Friends or self: hide Add friend. Incoming: Accept/Decline. Blocked: deny future requests.',D,2670,'UsersThree','PLANNED');
node('inbox','User 1 receives request','Private request list and accepted-friend rail. No chat service yet.',BX,2680,'Bell','P1 DESIGN');
decision('reply','User 1 response?',A,2680);
node('decline','Decline / cancel','Remove pending request. No friendship is created. Sender may cancel before acceptance.',A,2920,'XCircle','PLANNED');
node('accept','Accept request','Only receiver accepts. Cross-accept/retry handled atomically. Both users see one friendship.',BX,2920,'CheckCircle','PLANNED');
node('friendship','Accepted friendship','Stable member IDs connect both users. Username changes do not break their relationship.',C,2920,'Handshake','PLANNED');
node('groups','Private contact groups','User 1 organizes accepted friends. User 2 cannot read/edit User 1 groups. No shared group chat.',D,2920,'UsersThree','P1 DESIGN');
node('block','Block / unblock','Remove friendship, requests and group memberships. Deny future authenticated interaction.',E,2920,'Prohibit','PLANNED');
node('blockLimit','Authenticated block boundary','Blocked member sees unavailable. Signed-out public viewing cannot prove who is blocked. Unblock does not restore friendship.',E,3170,'ShieldWarning','GUARD');
node('preferences','Private notifications + DOB support','Birthday wishes opt-in is a separate Notifications save. DOB correction: contact admin; self-edit later.',A,3170,'Bell','P1 DESIGN');
node('guard','Two-member permission tests','User 1 cannot edit User 2. User 2 gets safe saved projection only. Anonymous access never returns owner-private data.',C,3170,'ShieldCheck','GUARD');
node('future','Future services · intentionally deferred','Chat, actual XP/rewards, coins/billing, 2FA, age rules, birthday delivery and profile download.',BX,3400,'LockSimple','PLANNED');

edge('owner','login','Sign in','right');edge('friend','entry','Visit profile');
edge('login','google','Google');edge('login','discord','Discord');edge('login','email','Password / code');
edge('google','auth','OAuth callback','right');edge('discord','auth','OAuth callback','right');edge('email','auth','Password','right');edge('email','otp','Email code');edge('otp','auth','Valid OTP','right');
edge('auth','validSession','Verify session','right');edge('validSession','authError','No');edge('validSession','account','Yes');edge('account','onboardGate','Owner gate','left');edge('onboardGate','onboard','No','left');edge('onboard','dashboard','Setup saved');edge('onboardGate','dashboard','Yes');
edge('entry','exists','Lookup');edge('exists','unavailable','No');edge('exists','visitor','Yes');
edge('dashboard','identity');edge('identity','appearance');edge('appearance','library');edge('dashboard','save','Edit draft','right');edge('identity','save','Profile fields','right');edge('appearance','media','Custom upload','right');edge('media','save','Validated asset');edge('library','links','Manual stats + favourites','right');edge('links','save','Profile links');
edge('save','saveGate','Submit','right');edge('saveGate','saveError','No');edge('saveGate','privateDB','Yes','right');edge('privateDB','publicDTO','Atomic saved snapshot');edge('publicDTO','visitor','Safe content','right');
edge('links','providerGate','Connect / verify','right');edge('providerGate','manual','Unavailable','left');edge('providerGate','proof','Supported','right');edge('proof','proofErrors','Proof lifecycle');
edge('rename','renameGate','Rename request','right');edge('renameGate','reserved','Yes');edge('renameGate','saveError','No: conflict / cooldown');
edge('visitor','addFriend');edge('addFriend','signedIn','Click Add friend');edge('signedIn','returnLogin','No');edge('signedIn','relation','Yes','left');edge('relation','outgoing','No relation','left');edge('relation','existing','Existing relation');edge('outgoing','inbox','Deliver to User 1');edge('inbox','reply','Owner action','left');edge('reply','decline','Decline');edge('reply','accept','Accept');edge('accept','friendship','Both sides','right');edge('friendship','groups','Owner-only organization','right');edge('friendship','block','Either member','right');edge('block','blockLimit','Revoke relationship');edge('blockLimit','unavailable','Blocked member');edge('dashboard','preferences','Separate preferences');edge('privateDB','guard','Enforce permissions');edge('groups','guard','Owner-only');


// Route feedback and bypass branches outside intervening cards.
function bypass(from,to,label,rail,sourceSide='right',targetSide='right'){const n=specs.findIndex(e=>e.from===from&&e.to===to),item={from,to,label,sourceSide,targetSide};if(n>=0)specs[n]=item;else specs.push(item);}
bypass('exists','visitor','Yes: safe public data',4220);
bypass('returnLogin','addFriend','Return + confirm',4280);
bypass('blockLimit','unavailable','Blocked access',4340);
bypass('relation','existing','Existing relationship',2640,'left','left');
bypass('renameGate','saveError','No: conflict / cooldown',1780,'left','left');
bypass('privateDB','guard','Permission checks',2600,'left','right');
bypass('dashboard','preferences','Private preferences',800);
bypass('links','save','Save profile links',900,'left','left');
edges.push(...routeBranches(nodes,specs,text,W,H));
const logo=(await fs.readFile('public/brand/infirals-mark.svg','utf8')).replace(/<svg[^>]*>/,'').replace('</svg>','').replaceAll('currentColor','#ffffff');
const bands=[['01 · AUTHENTICATION & STABLE IDENTITY',190,1060],['02 · OWNER DRAFT → SAVED PUBLIC OVERVIEW',1270,1330],['03 · TWO USERS, FRIENDSHIP & PRIVACY',2630,830]];
const bg=bands.map(([label,y])=>text(label,100,y*1.7+27,20,600,'#ffffff')).join('');
const phases=['P1 · COMPLETE','P2 · DATA / RLS','P3 · BACKEND','P4 · OWNER UI','P5 · VISITOR','P6 · REAL TESTS','P7 · RELEASE'];
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="canvas" x2="1" y2="1"><stop stop-color="#f1f1ed"/><stop offset="1" stop-color="#f9edbd"/></linearGradient><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#fffdf2" stop-opacity=".88"/><stop offset="1" stop-color="#f8f1d4" stop-opacity=".7"/></linearGradient></defs><svg x="100" y="50" width="92" height="70" viewBox="46 90 448 302">${logo}</svg>${text('INFIRALS · USER 1 ↔ USER 2',220,92,46,600,'#ffffff')}${text('ONE CONNECTED AUTH & MEMBER WORKFLOW',220,128,22,500,'#ffffff')}${text('LOCAL AUTH = current source · P1 DESIGN = approved local UI · PLANNED = later backend · GUARD = denial / retry / privacy',1650,90,20,400,'#ffffff')}${text('14 OCT 2026 · Public launch, provider approval and live member persistence are separate gates.',1650,125,18,400,'#ffffff')}${bg}${edges.join('')}${cards.join('')}<g id="Delivery-roadmap">${text('DELIVERY GATES · P1 COMPLETE, P2–P7 UNSTARTED',120,6179,24,600,'#ffffff')}${phases.map((label,i)=>`<rect x="${120+i*1060}" y="6239" width="560" height="70" rx="22" fill="${i===0?'#d8e3b9':'#ffffff70'}" stroke="#ffffff"/>${text(label,150+i*1060,6283,21,500)}`).join('')}${text('No Publish button or banner. First valid Save enables Overview. Real proofs/tokens never come from client flags. No deployment implied.',120,6443,20,400,'#ffffff')}</g></svg>`;
await fs.writeFile(`${out}/INFIRALS-USER1-USER2-WORKFLOW.svg`,svg);
await fs.writeFile(`${out}/connected-workflow-manifest.json`,JSON.stringify({width:W,height:H,nodes:[...nodes.keys()],nodeCount:nodes.size,edgeCount:edges.length,source:'Current auth source / P1 revised contract / owner Q&A',status:'P1 complete; member backend planned'},null,2));
console.log(`Created ${nodes.size} nodes and ${edges.length} branches`);
