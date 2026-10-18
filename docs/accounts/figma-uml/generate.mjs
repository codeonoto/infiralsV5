import fs from 'node:fs/promises';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as P from '@phosphor-icons/react/dist/ssr';
import * as B from '@fortawesome/free-brands-svg-icons';

const root = path.resolve('docs/accounts/figma-uml');
await fs.mkdir(root, {recursive:true});
const C={ink:'#202126',purple:'#D6A4FF',pink:'#F8C2F3',blue:'#B9E1FF',mint:'#DFFF97',orange:'#FFAF82',gold:'#FFDB99',cream:'#FFF8E8',gray:'#F1F2F5',green:'#D6F7E5',red:'#FFDCD9'};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const source=await fs.readFile('public/brand/infirals-mark.svg','utf8');
const mark=source.replace(/<svg[^>]*>/,'').replace('</svg>','').replaceAll('currentColor',C.ink);
const supa=await fs.readFile('docs/accounts/drawio-assets/supabase.svg','utf8');
const resend=await fs.readFile('docs/accounts/drawio-assets/resend.svg','utf8');
function icon(name,x,y,size=44){
 const b=B[name];
 if(b){const [w,h,,,d]=b.icon;return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${w} ${h}">${(Array.isArray(d)?d:[d]).map(p=>`<path fill="${name==='faDiscord'?'#5865F2':C.ink}" d="${p}"/>`).join('')}</svg>`;}
 if(name==='infirals')return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="46 90 448 302">${mark}</svg>`;
 if(name==='supabase'||name==='resend'){const svg=name==='supabase'?supa:resend;return svg.replace(/<svg[^>]*>/,tag=>tag.replace(/\swidth="[^"]*"/,'').replace(/\sheight="[^"]*"/,'').replace('<svg',`<svg x="${x}" y="${y}" width="${size}" height="${size}"`));}
 const component=P[name+'Icon']||P[name];
 if(!component)throw new Error('Unknown icon '+name);
 return renderToStaticMarkup(React.createElement(component,{size,weight:'regular',color:C.ink})).replace('<svg',`<svg x="${x}" y="${y}"`);
}
function text(t,x,y,{size=27,weight=400,anchor='middle',color=C.ink,line=1.28}={}){
 return t.split('\n').map((s,i)=>`<text x="${x}" y="${y+i*size*line}" font-family="Arial,Helvetica,sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}">${esc(s)}</text>`).join('');
}
function roundedPath(points,r=22){let d=`M ${points[0].join(' ')}`;for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),v=Math.min(r,l1/2,l2/2);if(!l1||!l2)continue;const p=[b[0]+(a[0]-b[0])*v/l1,b[1]+(a[1]-b[1])*v/l1],q=[b[0]+(c[0]-b[0])*v/l2,b[1]+(c[1]-b[1])*v/l2];d+=` L ${p.join(' ')} Q ${b.join(' ')} ${q.join(' ')}`;}return d+` L ${points.at(-1).join(' ')}`;}
class Board{
 constructor(num,title,kind,status){this.num=num;this.title=title;this.kind=kind;this.status=status;this.bg=[];this.edges=[];this.nodes=[];this.notes=[];this.meta=[];}
 zone(t,x,y,w,h,color=C.gray){this.bg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="38" fill="${color}" fill-opacity=".33"/>`+text(t,x+28,y+36,{size:20,weight:700,anchor:'start'}));}
 n(id,label,x,y,w=320,h=126,color=C.blue,ic=''){const has=!!ic;const max=Math.floor((w-(has?108:35))/12.5);const lines=[];for(const raw of label.split('\n')){let line='';for(const word of raw.split(' ')){if(line&&(line+' '+word).length>max){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);}const size=Math.min(26,(h-25)/(lines.length*1.28));let shape=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="${color}"/>`;if(has)shape+=`<circle cx="${x+45}" cy="${y+h/2}" r="31" fill="white" fill-opacity=".72"/>`+icon(ic,x+23,y+h/2-22);shape+=text(lines.join('\n'),has?x+78+(w-92)/2:x+w/2,y+h/2-(lines.length-1)*size*.64+size*.35,{size,weight:500});this.nodes.push(`<g id="${esc(id)}">${shape}</g>`);this.meta.push({id,label,x,y,w,h});return this;}
 d(id,label,x,y,w=250,h=150,color=C.gold){this.nodes.push(`<g id="${esc(id)}"><path d="M ${x+w/2} ${y} L ${x+w} ${y+h/2} L ${x+w/2} ${y+h} L ${x} ${y+h/2} Z" fill="${color}"/>`+text(label,x+w/2,y+h/2-(label.split('\n').length-1)*16+9,{size:25,weight:600})+'</g>');this.meta.push({id,label,x,y,w,h});}
 oval(id,label,x,y,w=320,h=120,color=C.mint,ic=''){this.nodes.push(`<g id="${esc(id)}"><ellipse cx="${x+w/2}" cy="${y+h/2}" rx="${w/2}" ry="${h/2}" fill="${color}"/>${ic?icon(ic,x+w/2-22,y+12):''}${text(label,x+w/2,y+h/2+(ic?26:8),{size:25,weight:600})}</g>`);this.meta.push({id,label,x,y,w,h});}
 dot(x,y,finish=false){this.nodes.push(`<circle cx="${x}" cy="${y}" r="${finish?17:11}" fill="${finish?'white':C.ink}" stroke="${C.ink}" stroke-width="3"/>${finish?`<circle cx="${x}" cy="${y}" r="10" fill="${C.ink}"/>`:''}`);}
 edge(points,label='',lx=0,ly=0,dashed=false,arrow=true){let s=`<path d="${roundedPath(points)}" fill="none" stroke="${C.ink}" stroke-width="3.2" stroke-linecap="round"${dashed?' stroke-dasharray="9 10"':''}/>`;if(arrow){const a=points.at(-2),b=points.at(-1),angle=Math.atan2(b[1]-a[1],b[0]-a[0]),sz=13;const p=[b[0]-sz*Math.cos(angle-.52),b[1]-sz*Math.sin(angle-.52)],q=[b[0]-sz*Math.cos(angle+.52),b[1]-sz*Math.sin(angle+.52)];s+=`<path d="M ${p.join(' ')} L ${b.join(' ')} L ${q.join(' ')}" fill="none" stroke="${C.ink}" stroke-width="3.2" stroke-linecap="round"/>`;}if(label){const width=Math.max(65,label.length*11);s+=`<rect x="${lx-width/2}" y="${ly-23}" width="${width}" height="31" rx="10" fill="white"/>`+text(label,lx,ly,{size:21,weight:500});}this.edges.push(s);}
 note(t,x,y,w=700,color=C.cream){const h=t.split('\n').length*30+36;this.notes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="${color}"/>`+text(t,x+22,y+36,{size:22,anchor:'start'}));}
 body(){return `<g id="Diagram-${this.num}-${esc(this.title)}"><rect width="2400" height="1500" rx="38" fill="white"/><rect x="60" y="50" width="92" height="92" rx="24" fill="${C.purple}"/>${icon('infirals',78,65,55)}${text(this.num+' / '+this.title,184,101,{size:52,weight:700,anchor:'start'})}${text(this.kind,184,144,{size:23,anchor:'start',color:'#666872'})}<rect x="1830" y="62" width="500" height="54" rx="27" fill="${this.status==='TO DEVELOP'?C.pink:C.green}"/>${text(this.status,2080,98,{size:22,weight:700})}${this.bg.join('')}${this.edges.join('')}${this.nodes.join('')}${this.notes.join('')}<line x1="65" y1="1395" x2="2335" y2="1395" stroke="#E4E4E8"/>${text('INFIRALS  /  12 OCT 2026  /  Local implementation ≠ public launch. Dashed paths = planned or conditional.',70,1440,{size:22,anchor:'start',color:'#666872'})}</g>`;}
 svg(){return `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1500" viewBox="0 0 2400 1500">${this.body()}</svg>`;}
}
const boards=[];
// 01: one real branching authentication overview.
{
 const b=new Board('01','Authentication routes','UML activity view · Google, Discord, password and email code','LOCAL CODE / VERIFY E2E');
 b.zone('SOCIAL SIGN-IN',75,215,720,680,C.purple);b.zone('EMAIL SIGN-IN',920,215,1395,680,C.blue);
 b.dot(115,440);b.edge([[126,440],[160,440]]);b.n('Open auth','Open /auth',160,385,260,110,C.purple,'UserCircle');b.d('Method','Choose\nmethod',490,365,250,150);
 b.n('Google','Google',90,625,285,108,C.purple,'faGoogle');b.n('Discord','Discord',460,625,285,108,C.purple,'faDiscord');
 b.n('Provider auth','Provider consent\nSupabase OAuth',255,800,340,116,C.blue,'supabase');
 b.n('Identifier','Username or email\nResolve on server',935,360,360,135,C.blue,'EnvelopeSimple');b.d('Credential','Password\nor code?',1360,350,250,150);
 b.n('Password','Turnstile + password\nSupabase verification',1740,270,450,132,C.blue,'LockKey');b.n('Send code','Turnstile + send code\nExisting users only',1720,580,470,132,C.blue,'faCloudflare');
 b.n('OTP verify','Enter email code\nVerify valid / unexpired',1720,775,470,126,C.blue,'Key');
 b.n('Callback','/auth/callback\nPKCE code exchange',90,1000,410,126,C.blue,'GitBranch');b.d('Session','Valid session?',950,985,280,155);
 b.n('Failure','Invalid / expired / cancelled\nGeneric error + retry',1540,1005,690,120,C.orange,'WarningCircle');
 b.d('Profile gate','Profile\nexists?',590,1160,260,150);b.n('Onboarding','No → choose username\nAccept terms; save profile',985,1190,450,120,C.gold,'UserCircle');b.oval('Account','Yes → /account',120,1190,350,120,C.mint);
 b.edge([[420,440],[490,440]]);b.edge([[615,515],[615,575],[232,575],[232,625]],'[Google]',345,565);b.edge([[615,575],[602,575],[602,625]],'[Discord]',670,565);b.edge([[232,733],[232,765],[425,765],[425,800]]);b.edge([[602,733],[602,765],[425,765]],'',0,0,false,false);
 b.edge([[740,440],[935,440]],'[email]',838,425);b.edge([[1295,427],[1360,427]]);b.edge([[1610,425],[1660,425],[1660,336],[1740,336]],'[password]',1660,250);b.edge([[1610,425],[1660,425],[1660,646],[1720,646]],'[code]',1645,545);b.edge([[1955,712],[1955,775]]);
 b.edge([[425,916],[425,958],[295,958],[295,1000]]);b.edge([[500,1063],[950,1063]]);b.edge([[2190,336],[2260,336],[2260,955],[1090,955],[1090,985]]);b.edge([[1955,901],[1955,955]],'',0,0,false,false);
 b.edge([[1230,1063],[1540,1063]],'[no]',1380,1046);b.edge([[1090,1140],[1090,1155],[720,1155],[720,1160]],'[yes]',965,1150);b.edge([[590,1235],[470,1235]],'[yes]',530,1218);b.edge([[850,1235],[985,1235]],'[no]',905,1218);
 b.edge([[1210,1310],[1210,1350],[295,1350],[295,1310]],'profile saved',755,1343);
 b.note('Username lookup needs the server-only secret.\nUntil configured, use email login. No resolved email is returned.',1490,1200,760);
 boards.push(b);
}
// 02: signup plus the mandatory profile fork.
{
 const b=new Board('02','Signup & profile onboarding','UML activity view · consent, verification and username ownership','LOCAL CODE / VERIFY E2E');
 b.dot(110,505);b.n('Signup entry','Create account',155,450,310,110,C.purple,'UserCircle');b.d('Signup method','Email or\nsocial?',545,430,255,150);
 b.n('Email form','Username + email + password\nRequired terms / privacy\nOptional email updates',950,265,600,160,C.blue,'EnvelopeSimple');b.n('Email create','Turnstile → Supabase signup\nConfirmation email',1660,290,590,136,C.blue,'supabase');
 b.n('Verify signup','Enter signup code\nInvalid / expired → retry',1660,545,590,130,C.gold,'Key');b.n('Social consent','Google / Discord consent\nSupabase → PKCE callback',950,740,600,140,C.purple,'faGoogle');b.d('Profile present','Profile\nalready saved?',1660,750,300,155);
 b.n('Choose username','Choose unique INFIRALS handle\nAccept terms / privacy\nOptional updates',135,850,640,150,C.gold,'UserCircle');b.n('Write profile','POST /account/profile\nValidate session + body',135,1120,510,120,C.blue,'ShieldCheck');b.n('RPC','complete_account_profile\nOwner comes from auth.uid()',845,1120,590,120,C.green,'Database');b.d('Unique handle','Handle\navailable?',1650,1098,290,164);b.oval('Account ready','Account ready',1990,1120,330,124,C.mint);
 b.edge([[465,505],[545,505]]);b.edge([[800,505],[875,505],[875,345],[950,345]],'[email]',887,280);b.edge([[1550,345],[1660,345]]);b.edge([[1955,426],[1955,545]]);b.edge([[1955,675],[1955,705],[455,705],[455,850]],'verified + setup needed',920,695);
 b.edge([[672,580],[672,660],[835,660],[835,810],[950,810]],'[social]',840,795);b.edge([[1550,810],[1660,827]]);b.edge([[1660,827],[1590,827],[1590,1015],[455,1015],[455,1000]],'[no]',1582,912);b.edge([[1960,827],[2305,827],[2305,1080],[2155,1080],[2155,1120]],'[yes]',2180,810);
 b.edge([[455,1000],[455,1120]]);b.edge([[645,1180],[845,1180]]);b.edge([[1435,1180],[1650,1180]]);b.edge([[1940,1180],[1990,1180]],'[yes]',1962,1164);b.edge([[1795,1262],[1795,1320],[50,1320],[50,925],[135,925]],'[taken → choose another]',1070,1310);
 b.note('Provider names never become INFIRALS usernames.\nMarketing preference is separate from the Notify Me list.',70,235,735);b.note('Private account_profiles already exists per setup record.\nOwner-only reads; writes through authenticated RPC.\nPublic profile editing is TO DEVELOP.',930,915,665,C.green);
 boards.push(b);
}
// 03: recovery as a state machine, with retry paths.
{
 const b=new Board('03','Recovery & session states','UML state-machine view · secure recovery, refresh and sign-out','LOCAL CODE / VERIFY E2E');
 b.dot(110,430);b.n('Signed out','Signed out\n/auth',180,365,340,132,C.purple,'LockKey');b.n('Recovery requested','Recovery requested\nUsername/email + Turnstile',680,300,470,150,C.blue,'EnvelopeSimple');b.n('Awaiting code','Awaiting recovery code\nResend cooldown',1360,300,430,150,C.gold,'Key');
 b.n('Recovery session','Verified recovery session\nEnter new password',1360,650,430,150,C.green,'ShieldCheck');b.n('Authenticated','Authenticated\nAccount profile gate',680,960,470,150,C.mint,'UserCircle');b.n('Change rejected','Password update rejected\nRequest a fresh recovery code',1870,650,440,150,C.orange,'WarningCircle');b.n('Session refresh','Refresh / validate session\nProtected auth/account routes',130,960,425,150,C.blue,'GitBranch');
 b.edge([[110,430],[180,430]]);b.edge([[520,430],[585,430],[585,375],[680,375]],'forgot password',610,315);b.edge([[1150,375],[1360,375]],'request accepted',1254,356);b.edge([[1575,450],[1575,650]],'valid recovery code',1575,535);b.edge([[1790,380],[1820,380],[1820,525],[1575,525],[1575,450]],'invalid/expired',1975,495);
 b.edge([[1360,725],[1240,725],[1240,880],[915,880],[915,960]],'password saved',1120,858);b.edge([[1790,725],[1870,725]],'update fails',1830,709);b.edge([[2090,650],[2090,200],[920,200],[920,300]],'retry recovery',1630,185);b.edge([[680,1035],[555,1035]],'next protected request',624,1017);
 b.edge([[342,960],[342,515]],'expired / invalid',360,717);b.edge([[555,1075],[625,1075],[625,1190],[915,1190],[915,1110]],'valid / refreshed',760,1174);b.edge([[915,1110],[915,1290],[68,1290],[68,490],[180,490]],'sign out: local session',465,1273);
 b.note('Supabase owns password hashing\nand code verification. Recovery code\n≠ a normal sign-in code.\nRecovery, refresh and logout need E2E proof.',1770,955,560);b.note('Current sign-out is scope: local.\nSigning out all devices is not exposed.',80,665,545,C.cream);
 boards.push(b);
}
// 04: interaction order plus an explicit alt fragment.
{
 const b=new Board('04','Email-code sign-in sequence','UML sequence view · API, authentication and delivery roles','LOCAL CODE / VERIFY E2E');
 const xs=[210,620,1070,1520,2020];const labels=['Member / browser','Next.js API','Supabase Auth','Resend SMTP','Member inbox'];const ics=['UserCircle','Globe','supabase','resend','EnvelopeSimple'];
 xs.forEach((x,i)=>{b.n('Participant '+labels[i],labels[i],x-175,225,350,116,[C.purple,C.blue,C.green,C.gold,C.pink][i],ics[i]);b.edge([[x,341],[x,1335]],'',0,0,true,false);});
 function msg(a,z,y,t,ret=false){b.edge([[xs[a],y],[xs[z],y]],t,(xs[a]+xs[z])/2,y-15,ret);}
 msg(0,1,410,'1. Send code + identifier + CAPTCHA');b.nodes.push(`<rect x="625" y="470" width="18" height="185" fill="${C.blue}" stroke="${C.ink}"/>`);
 b.note('Origin/body checks; username resolves privately.\nMissing secret → use email login.',700,485,705);
 msg(1,2,640,'2. signInWithOtp; shouldCreateUser:false');msg(2,3,735,'3. Deliver account code');msg(3,4,830,'4. Email delivered');msg(4,0,925,'5. Member reads code');msg(0,1,1030,'6. Verify email code');msg(1,2,1115,'7. verifyOtp: email');
 b.bg.push(`<rect x="70" y="1160" width="2200" height="210" rx="18" fill="none" stroke="${C.ink}" stroke-width="2"/>`+text('alt [valid code]',95,1190,{size:20,weight:700,anchor:'start'})+`<line x1="70" y1="1278" x2="2270" y2="1278" stroke="${C.ink}" stroke-dasharray="8 8"/>`+text('else [invalid / expired]',1440,1308,{size:20,weight:700,anchor:'start'}));
 msg(2,1,1215,'authenticated response',true);msg(1,0,1260,'/account → profile gate',true);msg(2,1,1310,'verification rejected',true);msg(1,0,1350,'generic error; retry',true);
 b.note('Unknown identifier: generic send response.\nAn accepted request does not prove email delivery.',1320,1015,890,C.orange);
 boards.push(b);
}
// 05: associations, use cases and actor boundaries.
{
 const b=new Board('05','Member service use cases','UML use-case view · implemented account actions and proposed product scope','MIXED / LABELLED');
 b.zone('CURRENT ACCOUNT CAPABILITIES · LOCAL CODE',610,245,785,1060,C.green);b.zone('TO DEVELOP · COMMUNITY & GAMES',1485,245,835,1060,C.pink);
 function actor(label,x,y,ic){b.nodes.push(icon(ic,x-45,y,90)+text(label,x,y+125,{size:28,weight:700}));}
 actor('Visitor',170,380,'UserCircle');actor('Member',170,850,'UsersThree');actor('Moderator\n(to develop)',2150,1040,'ShieldCheck');
 const cur=[['Authenticate / recover',305],['Complete username + consent',515],['View private account',725],['Sign out local session',935]];
 cur.forEach(([t,y])=>{b.oval(t,t,700,y,590,140,C.green);b.edge([[240,y<500?475:945],[565,y<500?475:945],[565,y+70],[700,y+70]],'',0,0,false,false);});
 b.edge([[240,945],[520,945],[520,1350],[1450,1350],[1450,375]],'',0,0,true,false);
 const fut=[['Edit public profile',305,'UserCircle'],['Friends + chat + squads',510,'UsersThree'],['Games + daily missions',715,'GameController'],['Coins + cosmetics + boards',920,'Coins']];fut.forEach(([t,y])=>{b.oval(t,t,1550,y,670,145,C.pink);b.edge([[1450,y+72],[1550,y+72]],'',0,0,true,false);});
 b.edge([[2150,1040],[2150,1000],[2220,1000]],'review reports',2180,1040,true,false);b.note('Existing auth is not the future social platform.\nEvery pink use case needs requirements, ownership rules,\nmoderation, testing and separate implementation.',120,1120,1140,C.gold);
 b.note('Account linking ≠ automatic account merging.\nExternal game data needs official provider permission.',1490,1175,800,C.cream);
 boards.push(b);
}
// 06: conceptual class model, not a deployed schema claim.
{
 const b=new Board('06','Domain relationships','UML class view · current account record plus conceptual future entities','MIXED / LABELLED');
 function cls(id,name,fields,x,y,w=440,h=270,planned=true,ic='Database'){
 b.nodes.push(`<g id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="${planned?C.pink:C.green}"/>${icon(ic,x+20,y+19,37)}${text(name,x+w/2+20,y+51,{size:29,weight:700})}<line x1="${x}" y1="${y+76}" x2="${x+w}" y2="${y+76}" stroke="${C.ink}" stroke-width="2"/>${text(planned?'«proposed / to develop»':'«current account data»',x+22,y+111,{size:21,anchor:'start',weight:700})}${text(fields,x+24,y+155,{size:23,anchor:'start'})}</g>`);}
 cls('AuthUser','AuthUser','id: UUID\nemail: private\nidentities: provider[]',60,250,440,270,false,'supabase');cls('PrivateProfile','PrivateProfile','user_id: UUID\nusername: unique\nconsent + preference times',700,250,510,270,false,'UserCircle');cls('PublicProfile','PublicProfile','avatar / bio / sections\nper-module visibility\nvisitor-safe projection',1420,250,490,270,true,'UserCircle');
 cls('ExternalConnection','ExternalConnection','member_id + provider_id\nverification status\nprivate token reference',60,750,440,280,true,'Link');cls('Friendship','Friendship','requester + recipient\npending / accepted / blocked\nmessage membership',700,750,510,280,true,'UsersThree');cls('GameSession','GameSession','participants + saved state\nvalidated result\nreplay / fraud status',1420,750,490,280,true,'GameController');
 cls('CoinLedger','CoinLedger','member_id + source_event\ncredit / debit / reversal\nidempotency key',1960,530,375,300,true,'Coins');
 b.edge([[500,385],[700,385]],'1 → 0..1',590,365,false,false);b.edge([[1210,385],[1420,385]],'1 → 0..1',1310,365,true,false);b.edge([[280,520],[280,750]],'1 → 0..*',300,650,true,false);
 b.edge([[950,520],[950,750]],'member 1 → 0..*',1020,650,true,false);b.edge([[1210,480],[1300,480],[1300,890],[1420,890]],'1 → 0..* participant',1320,710,true,false);b.edge([[1910,890],[2145,890],[2145,830]],'validated event',2050,919,true);
 b.edge([[1210,310],[1300,310],[1300,210],[2145,210],[2145,530]],'member 1 → 0..* entries',1745,199,true,false);
 b.note('Conceptual entities only. Proposed classes are not deployed tables.\nCredentials stay in Supabase Auth. Wallet balance comes from the ledger.\nPurchase, game reward and reversal must remain distinguishable.',60,1155,1580,C.gold);
 boards.push(b);
}
// 07: actual deployment roles plus a boxed extension boundary.
{
 const b=new Board('07','System components & boundaries','UML component/deployment view · no credentials or member records shown','MIXED / LABELLED');
 b.zone('BROWSER / PUBLIC CLIENT',60,225,530,1090,C.purple);b.zone('VERCEL / NEXT.JS',710,225,740,1090,C.blue);b.zone('MANAGED PROVIDERS',1570,225,760,780,C.green);
 b.n('AuthUI','Auth + profile forms\nPublishable key only',110,360,430,150,C.purple,'UserCircle');b.n('ProviderRedirect','Google / Discord\nProvider sign-in + consent',110,770,430,145,C.purple,'faDiscord');
 b.n('API','/auth/email\nOrigin + body + input checks',785,330,595,140,C.blue,'Globe');b.n('Resolver','Private username resolver\nServer-only secret if configured',785,565,595,140,C.gold,'Key');b.n('AccountGate','/account + proxy\nValidate user; profile gate\nRefresh cookies',785,860,595,160,C.blue,'ShieldCheck');
 b.n('AuthProvider','Supabase Auth\nUsers / identities / sessions',1625,330,640,150,C.green,'supabase');b.n('ProfileStore','Postgres account_profiles\nOwner-only RLS + creation RPC',1625,565,640,150,C.green,'Database');b.n('Delivery','Resend SMTP\nAccount verification + recovery',1625,800,640,135,C.gold,'resend');
 b.edge([[540,435],[785,400]],'same-origin request',660,378);b.edge([[1380,400],[1625,405]],'verify / send code',1500,383);b.edge([[1082,470],[1082,565]],'[username]',1140,535);b.edge([[1380,635],[1625,635]],'user_id lookup',1500,616);b.edge([[2265,405],[2310,405],[2310,867],[2265,867]],'auth email',2250,755);
 b.edge([[540,840],[635,840],[635,1120],[1510,1120],[1510,405],[1625,405]],'Supabase OAuth',1140,1105);b.edge([[1380,940],[1510,940],[1510,665],[1625,665]],'read own profile',1505,931);
 b.note('Cloudflare Turnstile: browser challenge → Supabase validation.\nPrivate responses use no-store. Passwords/codes are not profile fields.',765,1190,1450,C.cream);
 b.note('TO DEVELOP: authorized realtime, public profiles, chat,\nmatch coordination, reward ledger, payments and moderation.\nNo new backend or deployment is created by this diagram.',1600,1030,710,C.pink);
 boards.push(b);
}
// 08: branch and merge with a separate purchase lane.
{
 const b=new Board('08','Member activities & rewards','UML activity view · proposed daily loop, fair ranking and coins','TO DEVELOP');
 b.dot(110,435);b.n('Home','Member home\nToday + friends',160,375,330,125,C.purple,'UserCircle');b.d('Activity','Choose\nactivity',590,355,270,160);
 b.n('Profile','Edit profile\nPreview visitor visibility',1020,240,440,135,C.blue,'UserCircle');b.n('People','Find friends / squads\nAccepted friends → chat',1730,240,500,135,C.pink,'UsersThree');b.n('Play','Play eligible game\nChess / ludo / arcade',1010,580,455,135,C.blue,'GameController');b.n('Mission','Mission / event / referral\nOptional capped free spin',1710,580,550,135,C.gold,'Calendar');
 b.n('Validate','Validate action + eligibility\nCaps / duplicates / fraud checks',1210,840,720,145,C.green,'ShieldCheck');b.d('Eligible','Eligible\nreward?',730,835,290,165);b.n('Rejected','Reject / hold for review\nRetry or appeal as appropriate',100,840,500,140,C.orange,'WarningCircle');
 b.n('XP','XP + valid scores\nCannot buy XP',660,1135,440,135,C.mint,'Trophy');b.n('Coins','INFIRALS Coins ledger\nEarn / spend / reverse',1280,1135,460,135,C.gold,'Coins');b.n('Cosmetics','Themes / frames / badges\nCatalogue + values TBD',1830,1135,485,135,C.pink,'Wallet');
 b.edge([[490,438],[590,438]]);b.edge([[860,435],[935,435],[935,307],[1020,307]],'[profile]',930,265);b.edge([[860,435],[905,435],[905,195],[1980,195],[1980,240]],'[connect]',1760,185);
 b.edge([[725,515],[725,560],[1237,560],[1237,580]],'[play]',975,547);b.edge([[1985,375],[1985,580]],'[daily activity]',2050,480);
 b.edge([[1237,715],[1237,795],[1570,795],[1570,840]]);b.edge([[1985,715],[1985,795],[1570,795]],'',0,0,false,false);b.edge([[1210,912],[1020,912]]);b.edge([[730,912],[600,912]],'[no]',658,895);
 b.edge([[875,1000],[875,1060],[880,1060],[880,1135]],'[yes: XP eligible]',860,1099);b.edge([[875,1060],[1120,1060],[1120,1090],[1510,1090],[1510,1135]],'[coins eligible]',1370,1080);b.edge([[1740,1202],[1830,1202]],'spend',1780,1186);
 b.note('Live boards: friends / weekly / season. Purchases never improve rank.\nSkill boards exclude spin and referral bonuses.\nBrowser scores alone never authorize coin credits.',75,595,670,C.cream);
 b.note('LATER: cosmetic coin packs\nVerified payment → ledger.\nNo betting, paid spins or cash-out.\nAge/region/provider/legal review first.',75,1135,530,C.pink);
 boards.push(b);
}
// 09: reference-inspired phase composition, explicitly not a UML type.
{
 const b=new Board('09','Build, validate, evolve','Delivery roadmap · product stages, not a formal UML diagram','TO DEVELOP');
 b.zone('PHASE 0 / ALIGN',70,330,420,800,C.orange);b.zone('PHASE 1 / ACCOUNT FOUNDATION',560,250,750,610,C.blue);b.zone('PHASE 2 / COMMUNITY',1320,450,985,425,C.gold);b.zone('PHASE 3 / GAMES & PROGRESS',560,945,1000,385,C.purple);b.zone('PHASE 4 / REVIEW & EXPAND',1650,985,655,345,C.mint);
 b.n('Requirements','Audience + age / region\nBudget + privacy defaults\nModeration owner',105,430,350,230,C.orange,'GitBranch');b.n('AuthVerification','Verify real auth flows\nSignup / social / recovery\nSession + profile ownership',625,350,620,200,C.blue,'ShieldCheck');b.n('ProfileFriends','Public profile editor\nVisitor preview + friends\nBlock / report',1380,545,420,200,C.gold,'UsersThree');b.n('ChatEvents','Friends chat + squads\nLFG + creator events\nModeration workflow',1850,545,400,200,C.gold,'ChatCircle');
 b.n('GameMVP','One polished arcade game\nDaily mission + capped rewards',625,1045,495,150,C.purple,'GameController');b.n('Competitive','Chess, then ludo\nFair weekly leaderboards',1170,1045,330,150,C.purple,'Trophy');b.n('Expansion','Steam first; others after approval\nCosmetic packs after review\nRetention + abuse monitoring',1700,1060,555,175,C.mint,'faSteam');
 b.edge([[455,545],[520,545],[520,450],[625,450]]);b.edge([[1245,450],[1280,450],[1280,645],[1380,645]]);b.edge([[1800,645],[1850,645]]);b.edge([[2050,745],[2050,912],[870,912],[870,1045]]);b.edge([[1120,1120],[1170,1120]]);b.edge([[1500,1120],[1700,1148]]);
 b.note('LOCAL ACCOUNT CODE EXISTS\nReal-user E2E verification and public rollout remain separate.\nNo site/Worker deployment requested in this task.',625,625,620,C.green);
 b.note('Every new service: TO DEVELOP.\nGame API access is conditional.\nCoin values / caps / dates: TBD.',90,1160,415,C.cream);
 b.nodes.push(icon('faSteam',1740,1280,42)+text('Steam first',1800,1310,{size:22,anchor:'start'})+icon('faXbox',1990,1280,42)+text('Xbox: review',2050,1310,{size:22,anchor:'start'}));
 b.note('Measure meaningful returns, friends and completed challenges.\nAvoid unlimited rewards for idle tabs, message spam or repeated farming.',1390,235,900,C.cream);
 boards.push(b);
}
for(const b of boards)await fs.writeFile(path.join(root,`${b.num}-${b.title.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-')}.svg`),b.svg());
const pw=2400,ph=1500,gap=180,margin=80;
const names=['01 Authentication activity','02 Signup and onboarding','03 Recovery and session states','04 Email-code sequence','05 Member use cases','06 Domain classes','07 System components','08 Future services and rewards','09 Delivery roadmap'];
const atlas=`<svg xmlns="http://www.w3.org/2000/svg" width="7720" height="5560" viewBox="0 0 7720 5560"><rect width="7720" height="5560" fill="#F3F1F7"/>${text('INFIRALS / AUTH & MEMBER SERVICES',margin,135,{size:92,weight:700,anchor:'start'})}${text('Nine diagrams. Branches, exceptions and future scope. Select a diagram group and zoom to selection.',margin,210,{size:35,anchor:'start'})}<rect x="80" y="260" width="2430" height="80" rx="30" fill="${C.green}"/>${text('GREEN / BLUE = LOCAL CODE OR MANAGED SERVICES',110,314,{size:30,weight:700,anchor:'start'})}<rect x="2620" y="260" width="1820" height="80" rx="30" fill="${C.pink}"/>${text('PINK = TO DEVELOP / PROPOSED',2650,314,{size:30,weight:700,anchor:'start'})}<rect x="4540" y="260" width="3070" height="80" rx="30" fill="${C.gold}"/>${text('GOLD / ORANGE = CHOICE, REVIEW, VALIDATION OR RECOVERY',4570,314,{size:30,weight:700,anchor:'start'})}${boards.map((b,i)=>`<g id="Panel-${b.num}" transform="translate(${margin+(i%3)*(pw+gap)} ${440+Math.floor(i/3)*(ph+gap)})">${b.body()}</g>`).join('')}</svg>`;
await fs.writeFile(path.join(root,'INFIRALS-UML-ATLAS.svg'),atlas.replace(/id="Panel-(\d\d)"/g,(_,n)=>`id="${names[Number(n)-1]}"`));
await fs.writeFile(path.join(root,'manifest.json'),JSON.stringify(boards.map(b=>({number:b.num,title:b.title,type:b.kind,status:b.status,nodeCount:b.meta.length})),null,2));
console.log(JSON.stringify({diagrams:boards.length,path:path.join(root,'INFIRALS-UML-ATLAS.svg'),bytes:Buffer.byteLength(atlas)}));
