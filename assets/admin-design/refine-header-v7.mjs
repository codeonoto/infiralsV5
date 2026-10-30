import fs from 'node:fs';
let html=fs.readFileSync('assets/admin-design/admin-review-v5.html','utf8');
const match=html.match(/<!-- Search Pill -->\s*(<div[\s\S]*?<\/div>)\s*<!-- Refresh Action Button -->/);
if(!match)throw Error('Search pill not found');
let search=match[1].replace('class="','class="header-search ');
search=search.replace('<span class="text-[13px]">Find an admin section</span>','<input type="search" aria-label="Search admin sections" placeholder="Find an admin section" style="width:100%;min-width:0;border:0;outline:none;background:transparent;font:inherit;color:inherit">');
html=html.replace(match[1],'');
html=html.replace('<!-- Header Utilities -->',search+'\n<!-- Header Utilities -->');
html=html.replace('</head>',`<style>
/* Restore v5 typography; workspace links left, search centered, account controls right. */
.header-search{height:40px;width:250px;min-width:0}.header-search svg{flex-shrink:0}.header-search:focus-within{outline:2px solid #958152;outline-offset:2px}
@media(min-width:1200px){body>header{display:grid!important;grid-template-columns:minmax(0,1fr) 250px minmax(0,1fr);gap:20px;padding-inline:28px!important}body>header>div:first-child{display:flex!important;gap:20px;justify-self:start;white-space:nowrap}body>header nav a{padding-inline:14px!important;font-size:11px!important}body>header .header-search{grid-column:2;grid-row:1;justify-self:center}body>header>div:last-child{grid-column:3;grid-row:1;justify-self:end}}
@media(min-width:761px) and (max-width:1199px){body>header{display:grid!important;grid-template-columns:1fr auto;height:auto!important;min-height:120px;padding:14px 22px!important;gap:12px}body>header>div:first-child{gap:18px;grid-column:1;grid-row:1}body>header nav a{padding-inline:12px!important}body>header>div:last-child{grid-column:2;grid-row:1}.header-search{grid-column:1/-1;grid-row:2;justify-self:center;width:320px;max-width:100%}}
@media(max-width:760px){body>header .header-search{grid-column:1/-1;grid-row:3;justify-self:center;width:100%;max-width:400px}body>header>div:last-child{grid-column:2;grid-row:1}body>header>div:first-child{display:contents}body>header nav{grid-row:2}main>details+div>div:first-child>div:last-child{width:auto!important}}
</style></head>`);
fs.writeFileSync('assets/admin-design/admin-review-v7.html',html);
console.log('Saved v7: v5 fonts restored, workspace tabs left, search moved to header center.');
