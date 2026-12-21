// Importa o catálogo da Fnac (protegida por DataDome) através do browser Ardia, que corre no Mac.
// Corre a cada 30 min a partir do server.js. Só precisa da app Ardia aberta.
const fs=require('fs'),{execFile}=require('child_process')
const ARDIA='/Users/escaleira/.local/bin/ardia',ORIGIN='https://www.fnac.pt'
const CATS=['Portateis/Portateis-Ver-Tudo/n1114947','informatica/Portateis-Apple-MacBook/Portateis/s3044','Portateis/Portateis-Gaming/n1114749','Portateis/Portateis-Mobilidade/n96049','Portateis/Portateis-Casa-et-Escritorio/n1408358','Portateis/Portateis-Acer/n366643','Portateis/Portateis-Asus/n3045','Portateis/Portateis-HP/n3047','Portateis/Portateis-Lenovo/n366645','Portateis/Portateis-LG/n1366967','Portateis/Microsoft-Surface/n238371','informatica/Portateis-Google/Portateis/s1381464','Informatica-AI/Copilot-PC-Portateis-com-AI/n1499844','Portateis-Ultra-Leves/n1511887','Portateis-2-em-1/n1511889','Portateis-para-Criativos/n1511888','Oportunidades-Informatica/Computadores-Portateis/n1353294','Portateis/Outros-Computadores-Portateis-Usados-e-Recondicionados/n1216895','Computadores-Portateis/Portateis-Hibridos/n690744'].map(c=>ORIGIN+'/'+c)
const CACHE='tmp/fnac-cache.json',OUT='imports/fnac.pt.json'
const ardia=(file,timeout='9m')=>new Promise((ok,fail)=>execFile(ARDIA,['browse','script','--close','--timeout',timeout,'--out',file+'.out','-f',file],{maxBuffer:5e7,timeout:620000},(e,so,se)=>{
 if(e)return fail(Error((se||so||e.message).slice(0,300)))
 try{ok(JSON.parse(fs.readFileSync(file+'.out','utf8')))}catch(x){fail(x)}}))
const cache=fs.existsSync(CACHE)?JSON.parse(fs.readFileSync(CACHE)):{}
const PARSE=`html=>{const d=new DOMParser().parseFromString(html,'text/html');return [...d.querySelectorAll('.Article-item')].map(c=>{
 const inp=c.querySelector('input[name=products]'),a=c.querySelector('a.Article-title,.Article-desc a,a[href*="/a"]'),img=c.querySelector('img.Article-itemVisualImg');
 const price=c.querySelector('.userPrice,.f-priceBox-price,[class*=price]');
 return {id:inp?.dataset.prid,seller:inp?.dataset.sellername,stype:inp?.dataset.sellertype,title:(img?.alt||a?.textContent||'').trim(),url:a?.href,price:price?.textContent.replace(/\\s+/g,' ').trim(),text:c.innerText.replace(/\\s+/g,' ').slice(0,700)}})}`
const listScript=()=>`const cats=${JSON.stringify(CATS)};const parse=${JSON.stringify(PARSE)};
state.items={};state.log=[];
return await withTab('${ORIGIN}/',async p=>{
 for(const cat of cats){
  for(let i=1;i<=60;i++){
   const urls=[cat+(i>1?'?PageIndex='+i:'')];
   const rs=await p.evaluate(async([urls,parse])=>Promise.all(urls.map(async u=>{try{const r=await fetch(u,{credentials:'include'});if(!r.ok)return [];return (eval(parse))(await r.text())}catch(e){return []}})),[urls,parse]);
   let fresh=0,any=0;for(const items of rs)for(const x of items){any++;if(x.id&&!state.items[x.url]){state.items[x.url]=x;fresh++}}
   if(!any||!fresh)break;
   await new Promise(r=>setTimeout(r,1100))}}
 return Object.values(state.items)})`
const imgScript=urls=>`const urls=${JSON.stringify(urls)};
return await withTab('${ORIGIN}/',async p=>{const res={};
 for(let i=0;i<urls.length;i++){
  const r=await p.evaluate(async b=>Promise.all(b.map(async u=>{try{const t=await (await fetch(u,{credentials:'include'})).text();const d=new DOMParser().parseFromString(t,'text/html');
   const ld=[...d.querySelectorAll('script[type="application/ld+json"]')].map(s=>{try{return JSON.parse(s.textContent)}catch{return null}}).flat().filter(Boolean).find(x=>x['@type']==='Product');
   const o=[ld?.offers].flat()[0]||{};return [u,ld?{g:String(ld.gtin13||ld.gtin14||ld.gtin||ld.gtin8||''),im:[ld.image].flat().filter(x=>typeof x==='string'&&x.startsWith('https://')).slice(0,4),p:o.price,a:(o.availability||'').split('/').pop()}:null]}catch(e){return [u,null]}})),urls.slice(i,i+1));
  for(const [u,v] of r)if(v)res[u]=v;
  await new Promise(r=>setTimeout(r,1300))}
 return res})`
function row(x){
 const t=x.text,cart=/Adicionar ao Cesto/.test(x.price||''),supplier=/encomenda ao fornecedor/i.test(t)
 const stock=!cart||/esgotado/i.test(t)?'Sem stock':supplier?'Por confirmar':'Em stock'
 const m=(x.price||'').match(/^\s*([\d\s]+(?:,\d+)?)\s*€/),c=cache[x.url]
 let price=m?+m[1].replace(/\s/g,'').replace(',','.'):0;if(c?.p&&Math.abs(+c.p-price)<1)price=+c.p
 if(!(price>0))return
 const spec=(t.match(/Ver o produto(.*?)(?:Encomenda ao fornecedor|Entrega|Levanta|Ver stock|\d[\d ]*(?:,\d+)? €|$)/)||[])[1]?.replace(/\s+/g,' ').trim()||''
 const mk=x.stype&&x.stype!=='fnac'
 return {shop:'Fnac Portugal',title:x.title,price,desc:(spec+(mk?' · Vendido por '+x.seller+' (marketplace Fnac)':'')).slice(0,360),url:x.url,img:c?.im?.[0]||'',photos:c?.im||[],ean:c?.g||undefined,checked:Date.now(),stock,condition:/recondicionad|usado|segunda m/i.test(t)?'Recondicionado':'Novo',evidence:'Listagem da Fnac · '+(stock==='Sem stock'?'sem botão de compra':supplier?'encomenda ao fornecedor':'botão de compra ativo')}
}
;(async()=>{
 fs.writeFileSync('tmp/fnac-list.js',listScript())
 const items=await ardia('tmp/fnac-list.js')
 if(items.length<200)throw Error('Fnac: lista demasiado curta ('+items.length+'), ignorada')
 const todo=items.filter(x=>x.url&&cache[x.url]?.g===undefined).map(x=>x.url)
 for(let i=0;i<todo.length&&i<240;i+=60){
  // poucas fichas por ciclo: a DataDome bloqueia ritmos de robô
  fs.writeFileSync('tmp/fnac-img.js',imgScript(todo.slice(i,i+60)))
  try{Object.assign(cache,await ardia('tmp/fnac-img.js','4m'))}catch(e){console.log('Fnac imagens:',e.message);break}
  fs.writeFileSync(CACHE,JSON.stringify(cache))
 }
 const rows=items.map(row).filter(Boolean)
 fs.writeFileSync(OUT+'.tmp',JSON.stringify(rows));fs.renameSync(OUT+'.tmp',OUT)
 console.log('Fnac',rows.length,'com imagem',rows.filter(r=>r.img).length)
})().catch(e=>{console.log(e.message);process.exit(1)})
