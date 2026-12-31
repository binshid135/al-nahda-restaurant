import fs from 'node:fs/promises';
const {key,base,urls}=JSON.parse(await fs.readFile(new URL('./indexnow.json',import.meta.url),'utf8'));
const host=new URL(base).host;
const keyLocation=base+'/'+key+'.txt';
const proof=await fetch(keyLocation); if(!proof.ok||(await proof.text()).trim()!==key)throw new Error('Public IndexNow ownership file not found. Deploy before sending notifications.');
const urlList=process.argv.length>2?process.argv.slice(2).map(p=>new URL(p,base).href):urls;
if(urlList.some(u=>new URL(u).host!==host))throw new Error('Can only notify pages on '+host);
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host,key,keyLocation,urlList})});
console.log('IndexNow response:',r.status,await r.text()); if(!r.ok)process.exitCode=1;
