import fs from 'node:fs';
let html=fs.readFileSync('assets/admin-design/admin-review-v5.html','utf8');
html=html.replace('</head>',`<link href="https://fonts.googleapis.com/css2?family=Anton&display=swap" rel="stylesheet"><style>
/* Match esports .brandWord: Anton, natural 400 weight and normal tracking. */
h1,h2,h3,.font-heading{font-family:'Anton',sans-serif!important;font-weight:400!important;letter-spacing:normal!important;font-synthesis:none}h1{font-size:36px!important;line-height:1.2!important}h2{line-height:1.3!important}h3{font-size:26px!important;line-height:1.3!important}body>header .font-heading{font-size:24px!important;line-height:1!important}
@media(min-width:761px){body>header{display:grid!important;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:16px;padding-inline:clamp(16px,2.2vw,32px)!important}body>header>div:first-child{display:contents}body>header>div:first-child>a{grid-column:1;grid-row:1;justify-self:start}body>header nav{grid-column:2;grid-row:1;justify-self:center}body>header>div:last-child{grid-column:3;grid-row:1;justify-self:end}}
@media(max-width:760px){h1{font-size:30px!important}body>header .font-heading{font-size:22px!important}}
</style></head>`);
fs.writeFileSync('assets/admin-design/admin-review-v6.html',html);
console.log('Saved v6: exact esports Anton 400 titles; viewport-centered workspace tabs.');
