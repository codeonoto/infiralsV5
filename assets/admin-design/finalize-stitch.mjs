import fs from 'node:fs';
const base='assets/admin-design/';
let html=fs.readFileSync(base+'stitch-v3-desktop.html','utf8');
const asset=(file,type)=>`data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
const logo=asset('public/brand/infirals-mark.svg','image/svg+xml');
const coin=asset('public/assets/accounts/infirals-coin-carbon-yellow.webp','image/webp');
html=html.replace(/<svg aria-label="INFIRALS Logo"[\s\S]*?<\/svg>/,`<img src="${logo}" alt="INFIRALS infinity and feather logo" width="44" height="44" style="object-fit:contain;flex-shrink:0">`);
html=html.replace(/<!-- Coin stylized emblem -->\s*<svg[\s\S]*?<\/svg>/,`<img src="${coin}" alt="INF Coin" width="36" height="36" style="max-width:none;object-fit:contain">`);
html=html.replace('class="w-8 h-8 rounded-full bg-neutral-900 border-2 border-amber-400/90 shadow-sm flex items-center justify-center p-1 cursor-default group"','class="w-9 h-9 flex items-center justify-center cursor-default"');
// Keep the original account widgets' neutral/yellow palette, with no invented balance or level.
html=html.replace('</head>',`<style>
body,button,a,input{font-family:'Poppins',sans-serif!important}h1{font-weight:600!important}h2,h3{font-weight:500!important}.admin-mobile-nav{display:none}a:focus-visible,button:focus-visible{outline:2px solid #958152;outline-offset:4px}
@media(max-width:760px){body>header{height:auto!important;position:relative!important;padding:16px!important;display:grid!important;grid-template-columns:1fr auto;gap:14px}body>header>div:first-child{display:contents}body>header nav{grid-column:1/-1;grid-row:2;justify-content:center;max-width:100%}body>header nav a{padding:10px 12px!important;font-size:11px!important}body>header>div:last-child{grid-column:2;grid-row:1}body>header+div{display:block!important}aside{display:none!important}main{padding:22px 16px!important;min-width:0!important}main>div:first-child{align-items:flex-start!important;gap:12px}main input{max-width:150px}main .grid{grid-template-columns:minmax(0,1fr)!important}main .grid>*{min-width:0}main .grid.grid-cols-4{grid-template-columns:repeat(2,minmax(0,1fr))!important}main .col-span-2{grid-column:auto!important}h1{font-size:28px!important}.admin-mobile-nav{display:block;margin:16px 0;border:1px solid #e6e0d2;border-radius:20px;padding:13px 16px;background:#fff}.admin-mobile-nav nav{display:grid;gap:8px;margin-top:12px}.admin-mobile-nav a{padding:8px;border-radius:12px;font-size:12px}footer{flex-wrap:wrap;gap:10px}body{overflow-wrap:break-word}}
</style></head>`);
const sections=[['Overview',''],['Data overview','?section=data'],['Deployments','?section=deployments'],['Server monitoring','?section=server'],['Website analytics','?section=analytics'],['Alerts','?section=alerts']];
html=html.replace(/(<main[^>]*>)/,`$1<details class="admin-mobile-nav"><summary>Admin sections</summary><nav>${sections.map(([label,q])=>`<a href="/admin${q}">${label}</a>`).join('')}</nav></details>`);
fs.writeFileSync(base+'admin-review-v4.html',html);
if(!html.includes(logo)||!html.includes(coin)||html.includes('Stylized Infinity'))throw Error('Brand asset replacement failed');
console.log('Final design source: original logo and coin embedded; Poppins; responsive sections menu.');
