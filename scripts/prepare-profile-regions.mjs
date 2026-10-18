// Offline GeoNames country/admin1/cities15000 snapshot; no user data or API key.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const source=path.resolve('output/qa/profile-regions');
const lines=name=>fs.readFileSync(path.join(source,name),'utf8').split(/\r?\n/).filter(x=>x&&!x.startsWith('#')).map(x=>x.split('\t'));
const countries=new Map(lines('countryInfo.txt').map(r=>[r[0],r[4]]));
const states=new Map(lines('admin1CodesASCII.txt').map(r=>[r[0],r[2]||r[1]]));
const labels=new Set([...countries.values()]);
for(const [code,name] of states){const country=countries.get(code.split('.')[0]);if(country)labels.add(name+', '+country);}
for(const row of lines('cities/cities15000.txt')){
  if(row[6]!=='P'||!['PPL','PPLA','PPLA2','PPLA3','PPLA4','PPLC','PPLG'].includes(row[7]))continue;
  const country=countries.get(row[8]),state=states.get(row[8]+'.'+row[10]);
  if(country)labels.add([row[2]||row[1],state,country].filter(Boolean).join(', '));
}
const catalog=[...labels].filter(x=>Array.from(x).length<=80).sort();
fs.writeFileSync('src/content/profile-regions.json',JSON.stringify(catalog)+'\n');
const hashes=Object.fromEntries(['cities15000.zip','admin1CodesASCII.txt','countryInfo.txt'].map(f=>[f,createHash('sha256').update(fs.readFileSync(path.join(source,f))).digest('hex')]));
fs.writeFileSync('docs/accounts/profile/evidence/profile-region-catalog-20261014.json',JSON.stringify({date:'2026-10-14',source:'https://download.geonames.org/export/dump/',license:'CC BY 4.0; GeoNames attribution',transformation:'Countries, admin1 states/regions, populated-place cities15000 only; no coordinates, streets, buildings or postal codes retained. Labels bounded to 80 characters.',count:catalog.length,hashes,catalogSha256:createHash('sha256').update(fs.readFileSync('src/content/profile-regions.json')).digest('hex')},null,2)+'\n');
console.log(catalog.length+' region labels prepared');
