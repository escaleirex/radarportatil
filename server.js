// títulos que não são portáteis (o KuantoKusta mistura desktops e workstations na categoria)
const NOT_LAPTOP=/\b(tower|workstation|thinkstation|mini[ -]?pc|mac ?mini|mac ?studio|imac|all[- ]in[- ]one|aio|barebone|nuc|chromebox|thinkcentre|optiplex|prodesk|elitedesk|ideacentre|z[12] (?:mini|tower|sff)|(?:replacement|lcd) (?:lcd )?screen|lid assembly|desktop(?! replacement)|monitor|computador de secret[aá]ria|apple\s*care|protection plan|care\s*pack|contrato (?:estendido|extendido)|extended (?:service|warranty)|extens[ãa]o de garantia|danos acidentais|garantia (?:estendida|extendida|adicional)|hp care|lenovo premier|dell prosupport|asus perfect warranty)\b/i
const fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),{load}=require('cheerio'),get=require('util').promisify(require('child_process').execFile)
fs.mkdirSync('imports',{recursive:true});fs.mkdirSync('tmp',{recursive:true})
const clean=s=>s.replace(/\s+/g,' ').trim(), norm=s=>s.toLowerCase().replace(/intel|amd|apple|core|\W/g,'')
let $=load(fs.readFileSync('nb')),cpus=[]
$('tr').each((i,e)=>{
 let t=$(e),name=t.find('td').eq(1).text().trim(),[single,multi]=t.find('.bv_967').map((i,d)=>Number($(d).find('.bl_ch_value').text().split('n')[0])||0).get()
 let [cs,cm]=t.find(".bv_768").map((i,d)=>Number($(d).find(".bl_ch_value").text().split("n")[0])||0).get()
 if((multi||cm)&&/^(Apple M|Apple A18|Intel Core|AMD Ryzen|Qualcomm|Intel Pentium|Intel Celeron|MediaTek|AMD Athlon)/.test(name))cpus.push({name,single,multi,cs,cm})
})
function identify(s){
 let snap=s.toUpperCase().match(/X[12][A-Z]-\d+-\d+/)?.[0]
 if(snap&&/snapdragon/i.test(s))return cpus.find(x=>x.name.includes(snap))||{}
 if(/macbook air.*\bm[45]\b/i.test(s))return cpus.find(x=>x.name==='Apple '+s.match(/\bm[45]\b/i)[0].toUpperCase()+' 10-Core')||{}
 if(/macbook (?:air )?neo.*a18/i.test(s))return cpus.find(x=>x.name==='Apple A18 Pro')||{}
 let t=s.replace(/snapdragon (x2p-)/ig,'Snapdragon X2 Plus $1').replace(/snapdragon (x1p-)/ig,'Snapdragon X Plus $1').replace(/snapdragon (x1-)/ig,'Snapdragon X $1').replace(/(Intel|AMD|Apple|Core)\b/gi,' ').replace(/\bR([3579])\s+/gi,'Ryzen $1 ').replace(/[^a-z0-9]+/gi,' ').toLowerCase()
 let exact=[],matches=cpus.filter(({name})=>{
 let key=name.replace(/\b(Intel|AMD|Apple|Core)\b/gi,' ').trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
 if(name.startsWith('Apple')&&(!/macbook/i.test(t)||(/m\d+ +(pro|max|ultra)/i.test(t)&&key.length===1)))return false
 if(key.length===1&&!name.startsWith('Apple'))return false
 if(name.startsWith('Intel Core')&&/^\d$/.test(key[0])&&!/intel|core/i.test(s))return false
 if(name.startsWith('Intel Core')&&/^\d$/.test(key[0])&&/ryzen/i.test(t))return false
 if(new RegExp('\\b'+key.join(' *')+'\\b').test(t)){exact.push(name);return true}
 let end=key.at(-1)
 return /^\d{3,5}[a-z]+\d*$/.test(end)&&new RegExp('\\b'+end+'\\b').test(t)
 })
 if(exact.length===1&&matches.every(x=>exact.includes(x.name)||/ PRO /i.test(x.name)))return matches.find(x=>x.name===exact[0])
 return matches.length===1?matches[0]:{}
}
 function addRow(rows,shop,title,desc,url,img,price,status,condition){
 if(!(price>0)||!url||!/^https:\/\//.test(url)||NOT_LAPTOP.test(title))return
 let stock=({'InStock':'Em stock',LimitedAvailability:'Stock limitado',OutOfStock:'Sem stock',SoldOut:'Sem stock'})[status?.split('/').pop()]||'Por confirmar'
 let s=(title+' '+desc).replace(/(\d)\s*Go\b/gi,'$1GB').replace(/(\d)\s*To\b/gi,'$1TB').replace(/((?:RTX|GTX)\s*\d{4}(?:\s*Ti)?)\s+\d+\s*GB/gi,'$1 ').replace(/(\d)\s*GB\s*GDDR\d/gi,' GPU ').replace(/(\d)G(B)?(?=\d)/gi,'$1GB '),ram=+s.match(/\b(4|8|12|16|24|32|36|48|64|96|128)\s*GB\b/i)?.[1]||0,m=s.match(/\b(120|128|240|256|480|512|1000|1024|2000|2048|1(?=\s*TB)|2(?=\s*TB)|4(?=\s*TB))\s*(TB|GB)\b/i)
 let explicitRam=s.match(/\b(4|8|12|16|24|32|36|48|64|96|128)\s*GB\s*(?:de mem.ria|RAM|LPDDR|DDR)/i)
 if(explicitRam)ram=+explicitRam[1]
 let disk=m?+m[1]*(m[2].toUpperCase()==='TB'?1024:1):0
 let os=/macbook/i.test(title)?'macOS':/chrome ?os/i.test(s)?'ChromeOS':/linux/i.test(s)?'Linux':/free ?dos|sem sistema|s\/ sistema|no os/i.test(s)?'Sem SO':/windows|win11|w11|w10/i.test(s)?'Windows':'Por confirmar'
 rows.set(url,{title,desc,url,img,price:+price,shop,stock,ram,disk,os,condition:condition||(/recondicionado|refurbished/i.test(s)?'Recondicionado':'Por confirmar'),brand:s.match(/\b(ASUS|Apple|HP|Lenovo|MSI|Acer|Dell|Gigabyte|Huawei|Microsoft|Toshiba|Artemis|Samsung|LG|Fujitsu|Medion)\b/i)?.[0].toUpperCase()||title.replace(/^(PC )?Portátil (Gaming )?/i,'').split(' ')[0].replace(/macbook/i,'Apple').toUpperCase(),...identify(s)})
 }

let state={rows:[],errors:[]}
try{state=JSON.parse(fs.readFileSync('offers.json'))}catch{}
async function branches(rows){
 let queue=rows.filter(x=>['Rádio Popular','Globaldata','Tek4life'].includes(x.shop)&&x.stock!=='Sem stock')
 async function worker(){
 while(queue.length){
 let x=queue.shift()
 try{
 let raw=(await get('curl',['-fsSL','--max-time','14',x.url],{maxBuffer:8e6})).stdout
 let verified=require('./stock.cjs')(x,raw)
 for(let el of verified('script[type*=ld]').get()){try{let p=JSON.parse(verified(el).text());if(p['@type']==='Product'){x.ean=p.gtin13||p.gtin||p.gtin12||x.ean;x.mpn=p.mpn||x.mpn}}catch{}}
 let sel={'Globaldata':'.product-gallery-thumbnails img','Rádio Popular':'.mobileSwiper .swiper-zoom-container img','Tek4life':'media-gallery img'}[x.shop]
 x.photos=verified(sel).map((i,e)=>{let u=e.attribs.src||e.attribs['data-src'];if(!u||u.startsWith('data:'))return null;return new URL(u,x.url).href.replace(/(sw|width)=\d+/,'$1=800')}).get().slice(0,12)
 if(x.shop==='Tek4life'){
 let dom=verified,info=clean(dom('.tab-container-inner h4,.tab-container-inner p').map((i,e)=>dom(e).text()).get().join(' ')).slice(0,4000)||dom('meta[name=description]').attr('content')||''
 let cpu=identify(x.title+' '+info)
 if(!x.name&&cpu.name)Object.assign(x,cpu)
 x.detail=info.slice(0,380)
 let mat=info.match(/(?:chassis|estrutura|tampa|corpo|caixa|carcaça)[^.;]{0,40}?(alumínio|magnésio|plástico|policarbonato)/i)
 if(mat)x.build=mat[1].toLowerCase()
 if(/(?:RAM|memória)[^.;]{0,55}(soldad[ao]|soldered)/i.test(info))x.solder='Sim'
 await new Promise(r=>setTimeout(r,500))
 continue
 }
 if(x.shop==='Rádio Popular'){
 let dom=verified,spec={}
 dom('.characteristic-group').each((i,e)=>spec[clean(dom(e).find('.designation').text())]=clean(dom(e).find('.value').text()).replaceAll('\\',''))
 x.ean=spec.EAN;x.mpn=spec['Código Produto']
 let cpu=[spec['Família de processador'],spec['Modelo de processador']].filter(Boolean).join(' ').replace(/[™®]/g,'')
 x.detail=[cpu,spec['Resolução'],spec['Tamanho do ecrã na diagonal'],spec['Tipo de painel'],spec['Modelo da placa gráfica on-board'],spec['Modelo da placa gráfica discreto']].filter(Boolean).join(' · ')
 x.build=spec['Material do corpo do produto']?.toLowerCase()
 x.dedicated=spec['Placa gráfica discreta']
 x.integrated=spec['Placa gráfica on-board']
 Object.assign(x,identify(x.title+' '+cpu))
 await new Promise(r=>setTimeout(r,400))
 continue
 }
 x.locations=[...new Set([...raw.matchAll(/Loja ([^<>\n]{2,45}?) - (?:[1-9]\d* )?em stock/gi)].map(m=>m[1]))]
 let dom=verified,t=dom('p,li,td').map((i,e)=>dom(e).text()).get().filter(s=>s.length<800).join(' ')
 let build=t.match(/(?:chassis|estrutura|tampa|corpo|caixa|carcaça)[^.;]{0,40}?(alumínio|magnésio|plástico|policarbonato)/i)
 x.build=build?.[1].toLowerCase()
 x.cert=t.match(/MIL-STD-810[HG]/i)?.[0]
 if(/(?:RAM|memória)[^.;]{0,55}(soldad[ao]|soldered)/i.test(t))x.solder='Sim'
 }catch{x.locations=null;x.stock='Por confirmar';x.checked=null}
 await new Promise(r=>setTimeout(r,700))
 }}
 await Promise.all([worker(),worker()])
}
async function refresh(){
 let seenBit=new Set,rows=new Map,errors=[],prior=new Map(state.rows.map(x=>[x.url,x]))
 async function fetchRaw(url){
  const args=['-fsSL','--retry','2','--retry-delay','2','--max-time','24',url]
  try{return (await get('curl',args,{maxBuffer:12e6})).stdout}
  catch{await new Promise(r=>setTimeout(r,2000));return (await get('curl',args,{maxBuffer:12e6})).stdout}
 }
 async function page(url,shop){
 try{
 let raw=await fetchRaw(url),$=load(raw)
 const add=(...args)=>addRow(rows,shop,...args)
  if(shop==='Bitcc'){
 if(url.includes('/509-portateis')){
 let cards=$('article.product-miniature,article.js-product-miniature')
 if(!cards.length)cards=$('article')
 if(!cards.length)throw Error()
 for(let e of cards.get()){
 let link=$(e).find('a[href*="/portateis/"]').first().attr('href')
 if(!link?.startsWith('https://bitcc.pt/portateis/')||seenBit.has(link))continue
 seenBit.add(link)
 
 }
 return Math.max(1,...$('.pagination a').map((i,e)=>+$(e).text().trim()||1).get())
 }
 let title=clean($('h1').first().text()).replace(/^(Computador )?Portátil /i,'')
 let desc=clean($('#description').text()).slice(0,930)
 let price=+$('.current-price').first().text().replace(/\s/g,'').replace(/[^0-9,]/g,'').replace(',','.')
 let msg=clean($('#product-availability').text()),buy=$('#add-to-cart-or-refresh button.add-to-cart:not([disabled])').length
 let schema=$('script[type*=ld]').text().replaceAll('\\','')
 let positive=/em stock|disponível/i.test(msg)&&buy&&schema.includes('/InStock')
 let negative=/esgotado|sem stock|indisponível/i.test(msg)||schema.includes('/OutOfStock')
 if(!title||!price)return
 add(title,desc,url,$('meta[property="og:image"]').attr('content'),price,negative?'/OutOfStock':positive?(/últimos/i.test(msg)?'/LimitedAvailability':'/InStock'):'')
 let x=rows.get(url)
 if(x){x.checked=Date.now();x.title=x.title.replace(/''/g,'″');x.evidence=msg.replace(/[^\p{L}\p{N} ]/gu,'').trim();if(/Intel UHD Graphics/i.test(desc)&&!/RTX|GeForce|Radeon RX/i.test(desc)){x.integrated='Sim';x.dedicated='Não'}}
 return
 }
 if(shop==='KuantoKusta'){
 let {data,total}=JSON.parse(raw)
 if(!data?.length)return 0
 for(let p of data){
 if(!['Portáteis','Portáteis Recondicionados'].includes(p.category)||!p.url.startsWith('/p/')||!p.totalOffers)continue
 let href='https://www.kuantokusta.pt'+p.url
 add(p.name,p.totalOffers+' ofertas · preço mínimo anunciado',href,p.images[0],p.priceMin,'',p.category==='Portáteis Recondicionados'?'Recondicionado':undefined)
 if(rows.has(href))Object.assign(rows.get(href),{photos:p.images,brand:(p.brand||'Desconhecida').toUpperCase(),offers:p.totalOffers})
 }
 return Math.ceil(total/30)
 }
 if(shop==='MisterPC'){
 if(url.endsWith('/portateis/')||url.includes('/page/')){
 let links=[...new Set($('.product-thumb a').map((i,e)=>e.attribs.href).get().filter(x=>x.startsWith('https://loja.misterpc.pt/')))]
 if(!links.length)throw Error()
 for(let l of links){await page(l,shop);await new Promise(r=>setTimeout(r,350))}
 }else{
 let p=JSON.parse($('script[type="application/ld+json"]').first().text()),o=p.offers
 
 let desc=clean($('#tab-specification').text()).replace(/\(desempenho equivalente[^)]*\)/ig,'')
 add(p.name,desc,url,p.image,o.price,o.availability,o.itemCondition?.includes('Refurbished')?'Recondicionado':o.itemCondition?.includes('NewCondition')?'Novo':'Por confirmar')
 if(rows.has(url))require('./stock.cjs')(rows.get(url),raw)
 }
 return
 }
 if(shop==='Império Multimédia'){
 for(let p of JSON.parse(raw)){
 if(!p.categories.some(c=>c.id===13594))continue
 add(load(p.name).text(),clean(load(p.short_description).text()).slice(0,600),p.permalink,p.images[0]?.src,p.prices.price/100,p.is_on_backorder||!p.is_in_stock||!p.is_purchasable?'/OutOfStock':'/InStock')
 }
 return
 }
 if(shop==='Tek4life'){
 if(!$('.product-grid__item').length)throw Error()
 $('.product-grid__item').each((i,e)=>{
 let card=$(e),img=card.find('img').filter((i,e)=>/port.til|macbook|laptop/i.test(e.attribs.alt||'')).first(),title=img.attr('alt')
 if(!title)return
 let price=card.find('.price').first().text().replace(/[^0-9,]/g,'').replace(',','.')
 add(title,'',new URL(card.find('a').first().attr('href'),url).href,new URL(img.attr('src'),url).href,price,({'in-stock':'/InStock','out-of-stock':'/OutOfStock'})[card.find('[data-stock-status]').first().attr('data-stock-status')])
 })
 return +$('[data-last-page]').first().attr('data-last-page')||1
 }
 if(shop==='Globaldata'){
 let items=JSON.parse($('script[type="application/ld+json"]').first().text()).itemListElement
 for(let {item:p} of items)add(p.name,clean(load(p.description)('li').map((i,e)=>$(e).text()).get().join(' · ')),p.url,p.image,p.offers.price,p.offers.availability)
 return Math.max(1,...$('a[href*="?page="]').map((i,e)=>+e.attribs.href.split('page=')[1]||1).get())
 }else{
 if(!$('.product-grid-module').length)throw Error()
 $('.product-grid-module').each((i,e)=>{
 let v=k=>{let a=$(e).find('[itemprop='+k+']').first();return a.attr('content')||a.attr('href')||a.attr('src')||clean(a.text())}
 add(v('name'),v('description'),v('url'),v('image'),v('price'),v('availability'))
 })
 }
 }catch{errors.push(url)}
 }
 const g='https://www.globaldata.pt/computadores/computadores-portateis'
 await Promise.all([
 (async()=>{for(let cid of [3,116]){let u='https://api.kuantokusta.pt/products?categoryId='+cid+'&rows=30&page=',n=await page(u+1,'KuantoKusta')
 for(let i=2;i<=Math.min(200,n);i++){await new Promise(r=>setTimeout(r,300));if(!await page(u+i,'KuantoKusta'))break}}})(),
 (async()=>{
 let b='https://bitcc.pt/509-portateis',n=await page(b,'Bitcc')
 for(let i=2;i<=Math.min(15,n);i++){await new Promise(r=>setTimeout(r,1100));await page(b+'?page='+i,'Bitcc')}
 let links=[...seenBit],start=Math.floor(Date.now()/1600000)*12%Math.max(1,links.length)
 let selected=new Set([...Object.values(sellers()).flat().filter(q=>q.direct).map(q=>q.direct),...links.slice(start).concat(links.slice(0,start)).slice(0,12)])
 for(let link of selected){await page(link,'Bitcc');await new Promise(r=>setTimeout(r,1700))}
 })(),
 page('https://imperiomultimedia.pt/wp-json/wc/store/v1/products?category=13594&per_page=100','Império Multimédia'),
 (async()=>{let t='https://www.tek4life.pt/collections/portateis',n=await page(t,'Tek4life');for(let i=2;i<=Math.min(15,n);i++){await new Promise(r=>setTimeout(r,950));await page(t+'?page='+i,'Tek4life')}})(),
 (async()=>{for(let p of ['','page/2/']){await page('https://loja.misterpc.pt/portateis/'+p,'MisterPC');await new Promise(r=>setTimeout(r,500))}})(),(async()=>{let n=await page(g,'Globaldata');for(let i=2;i<=Math.min(n,30);i++){await new Promise(r=>setTimeout(r,350));await page(g+'?page='+i,'Globaldata')}})(),(async()=>{for(let c of ['computadores-portateis','portateis-tradicionais-1','portateis-hibridos','portateis-gaming-3']){await page('https://www.radiopopular.pt/categoria/'+c,'Rádio Popular');await new Promise(r=>setTimeout(r,450))}})()])
 for(let [url,x] of rows){let old=prior.get(url)
 if(old?.detail&&!x.name)Object.assign(x,identify(x.title+' '+old.detail))
 if(old?.checked&&Date.now()-old.checked<1800000&&x.stock!=='Sem stock'&&old.stock===x.stock&&!x.checked){
 for(let k of ['locations','checked','evidence','kg','wh','touch','screen','color','hours','refresh'])x[k]=old[k]
 }
 if(old)for(let k of ['ean','mpn','photos','build','cert','detail','dedicated','integrated','solder'])if(old[k])x[k]=old[k]}
 state={rows:[...rows.values()],errors,time:Date.now()}
 for(let x of state.rows)if(!x.checked&&x.stock!=='Sem stock'){x.stock='Por confirmar';x.locations=[]}
 fs.writeFileSync('offers.json',JSON.stringify(state))
 console.log(rows.size,errors)
 branches(state.rows).then(()=>fs.writeFileSync('offers.json',JSON.stringify(state)))
 require('child_process').execFile(process.execPath,['fetchcpu.cjs'],()=>{})
 setTimeout(refresh,1800000)
}
for(let x of state.rows)if(!x.checked&&x.stock!=='Sem stock'){x.stock='Por confirmar';x.locations=[]}
refresh()
const extraCache=new Map()
function extraRows(){
 let all=[]
 for(let file of fs.readdirSync('imports').filter(f=>f.endsWith('.json'))){
 let path='imports/'+file,mtime
 try{mtime=fs.statSync(path).mtimeMs}catch{continue}
 let entry=extraCache.get(file)
 if(entry?.mtime!==mtime){
 let rows=new Map(),parsed=[]
 try{parsed=JSON.parse(fs.readFileSync(path))}catch{continue}
 for(let p of parsed){
 if(!p.title||!p.url||/keyboard|teclado para|type cover|arc mouse|surface (slim )?pen|stylus|estilete|mala para|caneta para|protector|para (?:portátil|macbook)|^bolsa|smartphone|monitor portátil|docking station|adaptador usb|^tablet |^desktop|^mini pc|carregador para|^impressora|apple\s*care|protection plan|care\s*pack|contrato (?:estendido|extendido)|extended (?:service|warranty)|extens[ãa]o de garantia|danos acidentais|garantia (?:estendida|extendida|adicional)|hp care|lenovo premier|dell prosupport|asus perfect warranty/i.test(p.title))continue
 if(!/\b(?:4|8|12|16|18|24|32|36|48|64|96|128|256|512)\s*gb|ssd|macbook|thinkpad|vivobook|ideapad|elitebook/i.test(p.title+' '+p.desc))continue
 addRow(rows,p.shop,p.title,p.desc,p.url,p.img,p.price,'',p.condition)
 let x=rows.get(p.url)
 if(x)Object.assign(x,{ean:p.ean||p.img?.match(/\/(\d{13})_PIC/i)?.[1],mpn:p.mpn||x.mpn,photos:p.photos,checked:p.checked,evidence:p.evidence,stock:p.stock||'Por confirmar',...(p.source?{source:p.source}:{}),...(p.observed?{observed:p.observed}:{})})
 }
 entry={mtime,rows:[...rows.values()]};extraCache.set(file,entry)
 }
 all.push(...entry.rows.filter(x=>Date.now()-x.checked<86400000))
 }
 return all
}
function scheduleImport(script,delay,first=delay){
 const run=()=>require('child_process').execFile(process.execPath,script.split(' '),(e,so,se)=>{
  if(so&&so.trim())console.log('['+script+']',so.trim())
  if(e)console.error('['+script+']',(se||e.message).trim().slice(0,300))
  setTimeout(run,delay)
 })
 setTimeout(run,first)
}
scheduleImport('woo.cjs',1200000)
scheduleImport('crawl.cjs',480000)
scheduleImport('darty.cjs',1800000)
scheduleImport('pcdiga.cjs',1800000)
scheduleImport('meo.cjs',1800000)
scheduleImport('poupando.cjs',1800000)
scheduleImport('forretas.cjs',1800000)
scheduleImport('sapocheck.cjs',1800000)
scheduleImport('awin.cjs',1800000)
// restantes categorias (imports/cat/), desfasadas dos coletores de portáteis que usam as mesmas lojas
scheduleImport('categorias.cjs darty',1800000,fs.existsSync('imports/cat')?900000:5000)
scheduleImport('categorias.cjs poupando',1200000,fs.existsSync('imports/cat')?900000:5000)
scheduleImport('categorias.cjs forretas',1200000,fs.existsSync('imports/cat/_subs.forretas-fnac.json')?600000:30000)
// lojas especializadas, de 3 em 3 horas, com arranques espaçados
for(const [i,job] of ['musifex','discos','lego'].entries())scheduleImport('lojas.cjs '+job,10800000,fs.existsSync('imports/cat/_subs.'+job+'.json')?3600000+i*900000:20000+i*300000)
// lojas com API aberta de 3 em 3 horas; fichas por sitemap em contínuo, com o ritmo limitado dentro do próprio script
scheduleImport('lojas.cjs apis',10800000,60000)
scheduleImport('fichas.cjs 25',300000,120000)
scheduleImport('navegador.cjs',21600000,240000) // só onde houver Ardia aberto
// desativado a pedido: scheduleImport('fnac.cjs',1800000)
// unificado em kkoffers.cjs (evita ligações paralelas ao Ardia e duplica menos pedidos): scheduleImport('kkspecs.cjs',1800000)
scheduleImport('kkoffers.cjs',1800000)
scheduleImport('icecat.cjs',1800000,60000)
const {facts,gtin,partCode,modelCode,macKey,MACS,agree}=require('./ficha-filtros.cjs')
let specCache={mtime:0,data:{},ean:new Map(),facts:{}}
function specs(){
 try{let m=['specs.json','icecat.json'].map(f=>fs.existsSync(f)?fs.statSync(f).mtimeMs:0).join()
 if(m!==specCache.mtime){let data=fs.existsSync('specs.json')?JSON.parse(fs.readFileSync('specs.json')):{},ean=new Map()
 for(let [k,v] of Object.entries(fs.existsSync('icecat.json')?JSON.parse(fs.readFileSync('icecat.json')):{}))if(v.g){data['ic'+k]=v;ean.set(k,'ic'+k)}
 for(let [id,v] of Object.entries(data))for(let e of v.e||[]){let k=gtin(e);if(k&&(v.g?.length||!ean.has(k)))ean.set(k,id)}
 specCache={mtime:m,data,ean,facts:Object.fromEntries(Object.entries(data).map(([id,v])=>[id,facts(v,identify)]))}}}catch(e){console.error('Fichas:',e.message)}
 return specCache
}
// liga cada oferta à melhor ficha: a do próprio produto, a do mesmo EAN ou referência, e por fim a da mesma configuração noutra loja
function linkSpecs(data,sp){
 const full=id=>sp.data[id]?.g?.length,models=new Map(),macs={}
 const same=(a,b)=>['inch','res','hz','cpu','ram','disk'].every(k=>sp.facts[a][k]===sp.facts[b][k])
 const model=(t,id)=>{const c=modelCode(t),old=models.get(c);if(c&&old===undefined)models.set(c,id);else if(c&&old&&old!==id&&!same(old,id))models.set(c,null)}
 for(const x of data){
  const own=x.url.match(/kuantokusta\.pt\/p\/(\d+)/)?.[1],part=partCode(x)
  const ids=[own,...[x.ean,...(sp.data[own]?.e||[])].map(e=>sp.ean.get(gtin(e))),part&&'ic'+part].filter(id=>sp.data[id])
  x.spec=ids.find(full)||ids[0]
 }
 for(const x of data)if(full(x.spec)){model(x.title,x.spec);const k=macKey(x);if(k)(macs[k]??=new Set()).add(x.spec)}
 for(const [id,v] of Object.entries(sp.data))if(v.t&&v.g?.length&&!models.has(modelCode(v.t)))model(v.t,id)
 for(const x of data){
  if(!full(x.spec)){const id=models.get(modelCode(x.title));if(id)x.spec=id}
  const k=macKey(x);if(k&&(macs[k]||MACS[k]))x.base=k
 }
 return Object.fromEntries([...new Set(data.map(x=>x.base).filter(Boolean))].map(k=>[k,{...MACS[k],...agree([...macs[k]||[]].map(id=>sp.facts[id]))}]))
}
const sellers=()=>fs.existsSync('sellers.json')?JSON.parse(fs.readFileSync('sellers.json')):{}
const SHARES_FILE='shares.json'
let sharesData={}
try{if(fs.existsSync(SHARES_FILE))sharesData=JSON.parse(fs.readFileSync(SHARES_FILE,'utf8'))}catch{}
function saveShares(){fs.writeFileSync(SHARES_FILE+'.tmp',JSON.stringify(sharesData));fs.renameSync(SHARES_FILE+'.tmp',SHARES_FILE)}
const HAS_ARDIA=fs.existsSync(process.env.ARDIA_BIN||'/Users/escaleira/.local/bin/ardia')
function catalogue(){
 const rawExtra=extraRows(),quotesById=sellers(),sp=specs()
 const directUrls=new Set(rawExtra.filter(x=>!x.source).map(x=>x.url))
 for(let row of state.rows)if(row.shop!=='KuantoKusta')directUrls.add(row.url)
 const seenAgg=new Map(),data=[]
 for(let x of rawExtra){
  if(!x.source){data.push(x);continue}
  if(directUrls.has(x.url))continue
  const k=x.shop+'|'+x.url
  const prev=seenAgg.get(k)
  if(!prev||x.price<prev.price)seenAgg.set(k,x)
 }
 data.push(...seenAgg.values())
 const fnacDirect=data.some(x=>x.shop==='Fnac Portugal'&&!x.source)
 for(let row of state.rows){
 if(NOT_LAPTOP.test(row.title))continue
 if(row.shop!=='KuantoKusta'){data.push(row);continue}
 const base={...row,source:'KuantoKusta',shop:null}
 const quotes=quotesById[row.url.split('/')[4]]||[]
 data.push(base)
 for(let q of quotes){
 if(q.direct||(HAS_ARDIA&&Date.now()-Date.parse(q.date)>7*86400000)||q.shop==='Fnac Portugal'&&fnacDirect)continue
 data.push({...base,shop:q.shop,price:q.price,observed:q.date,go:q.sid?'https://www.kuantokusta.pt/follow/products/'+row.url.split('/')[4]+'/offers/'+q.sid:undefined,offers:undefined,desc:'Preço publicado pelo vendedor no KuantoKusta. Confirma a variante na loja.',url:row.url+'#vendedor-'+encodeURIComponent(q.shop)})
 }
 }
 return data
}
let apiCache={key:'',raw:null,gz:null}
function apiPayload(){
 const mtimes=[state.time||0,fs.existsSync('sellers.json')?fs.statSync('sellers.json').mtimeMs:0,...['specs.json','icecat.json'].map(f=>fs.existsSync(f)?fs.statSync(f).mtimeMs:0),...fs.readdirSync('imports').filter(f=>f.endsWith('.json')).map(f=>{try{return f+':'+fs.statSync('imports/'+f).mtimeMs}catch{return ''}})].join('|')
 if(apiCache.key!==mtimes){
  const rows=catalogue(),known=specs().facts,bases=linkSpecs(rows,specs())
  const raw=Buffer.from(JSON.stringify({...state,rows,facts:{...bases,...Object.fromEntries(rows.filter(x=>x.spec).map(x=>[x.spec,known[x.spec]]))},scores:JSON.parse(fs.readFileSync('scores.json'))}))
  apiCache={key:mtimes,raw,gz:zlib.gzipSync(raw,{level:6})}
 }
 return apiCache
}
// outras categorias: ficheiros próprios em imports/cat/, sem tocar no catálogo de portáteis
const {IDS:CATS,UA,poupandoShop}=require('./categorias.cjs'),catCache={},shopLinks=new Map()
// subcategorias de cada categoria, somadas dos resumos que os coletores escrevem
function catSubs(){
 const sum={}
 for(const f of fs.existsSync('imports/cat')?fs.readdirSync('imports/cat'):[])if(f.startsWith('_subs.')&&f.endsWith('.json'))try{for(const [id,m] of Object.entries(JSON.parse(fs.readFileSync('imports/cat/'+f))))for(const [k,n] of Object.entries(m))(sum[id]??={})[k]=(sum[id][k]||0)+n}catch(e){console.error(f,e.message)}
 return sum
}
function catPayload(cat){
 const files=(fs.existsSync('imports/cat')?fs.readdirSync('imports/cat'):[]).filter(f=>f.startsWith(cat+'.')&&f.endsWith('.json')).map(f=>'imports/cat/'+f)
 const key=files.map(f=>{try{return f+fs.statSync(f).mtimeMs}catch{return ''}}).join('|')
 if(catCache[cat]?.key!==key){
  const rows=[]
  for(const f of files)try{rows.push(...JSON.parse(fs.readFileSync(f)).filter(x=>x.price>0&&/^https:\/\//.test(x.url||'')&&Date.now()-x.checked<172800000))}catch(e){console.error(f,e.message)}
  // a oferta direta da loja prevalece sobre a mesma oferta vista num agregador
  const direct=new Set(rows.filter(x=>!x.source).map(x=>x.url))
  const raw=Buffer.from(JSON.stringify({rows:rows.filter(x=>!x.source||!direct.has(x.url)),errors:[],scores:{},time:rows.reduce((m,x)=>Math.max(m,x.checked),0)}))
  catCache[cat]={key,gz:zlib.gzipSync(raw,{level:6})}
 }
 return catCache[cat].gz
}
function sendBody(req,res,ct,buf){
 res.setHeader('Content-Type',ct)
 if(/\bgzip\b/i.test(req.headers['accept-encoding']||'')&&buf.length>1024){
  res.setHeader('Content-Encoding','gzip');res.setHeader('Vary','Accept-Encoding')
  return res.end(zlib.gzipSync(buf,{level:6}))
 }
 res.end(buf)
}
require('http').createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const pathname=(req.url||'/').split('?')[0]
 const PUBLIC_ORIGIN=(process.env.PUBLIC_ORIGIN||'https://radarportatil.escaleira.dev').replace(/\/$/,'')
 if(req.method==='POST'&&pathname==='/hooks/deploy'){
  const secret=(process.env.DEPLOY_SECRET||(fs.existsSync('.deploy-secret')?fs.readFileSync('.deploy-secret','utf8').trim():''))
  if(!secret){res.statusCode=404;return res.end('Not configured')}
  const chunks=[];let len=0,tooBig=false
  req.on('data',c=>{len+=c.length;if(len>524288){tooBig=true;req.destroy();return}chunks.push(c)})
  req.on('end',()=>{
   if(tooBig){res.statusCode=413;return res.end('Payload too large')}
   const raw=Buffer.concat(chunks),sig=String(req.headers['x-hub-signature-256']||'')
   const expected='sha256='+crypto.createHmac('sha256',secret).update(raw).digest('hex')
   const ok=sig.length===expected.length&&crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected))
   if(!ok){res.statusCode=401;return res.end('Invalid signature')}
   const ev=String(req.headers['x-github-event']||'')
   if(ev==='ping'){res.setHeader('Content-Type','application/json');return res.end('{"ok":true,"event":"ping"}')}
   if(ev!=='push'){res.setHeader('Content-Type','application/json');return res.end('{"ok":true,"ignored":true}')}
   try{
    const payload=JSON.parse(raw.toString('utf8'))
    if(payload.ref!=='refs/heads/main'){res.setHeader('Content-Type','application/json');return res.end('{"ok":true,"ignored":true}')}
   }catch{res.statusCode=400;return res.end('Invalid JSON')}
   const {spawn}=require('child_process'),script=require('path').join(__dirname,'deploy.sh')
   const unit='radarportatil-deploy-'+Date.now()
   const child=spawn('systemd-run',['--user','--no-block','--collect','--unit='+unit,'/bin/bash',script],{detached:true,stdio:'ignore'})
   child.on('error',()=>spawn('/bin/bash',[script],{detached:true,stdio:'ignore'}).unref())
   child.unref()
   res.statusCode=202;res.setHeader('Content-Type','application/json')
   return res.end('{"ok":true,"queued":true}')
  })
  return
 }
 if(req.method==='POST'&&pathname==='/share'){
  let body='',tooBig=false
  req.on('data',c=>{body+=c;if(body.length>150000){tooBig=true;req.destroy()}})
  req.on('end',async()=>{
   if(tooBig){res.statusCode=413;return res.end('Payload too large')}
   try{
    const p=JSON.parse(body||'{}')
    const urls=[...new Set((Array.isArray(p.urls)?p.urls:[]).filter(u=>typeof u==='string'&&/^https?:\/\//.test(u)))].slice(0,12)
    if(!urls.length){res.statusCode=400;return res.end('No URLs')}
    const shareUrl=id=>PUBLIC_ORIGIN+'/?'+(CATS.includes(p.cat)?'cat='+p.cat+'&':'')+'c='+encodeURIComponent(id)
    const host=String(req.headers.host||'').split(':')[0]
    const isLocal=host==='127.0.0.1'||host==='localhost'
    if(isLocal&&!req.headers['x-radar-local-only']){
     try{
      const r=await fetch(PUBLIC_ORIGIN+'/share',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(8000)})
      if(r.ok){
       const j=await r.json()
       if(j.id){
        res.setHeader('Content-Type','application/json')
        return res.end(JSON.stringify({id:j.id,url:shareUrl(j.id)}))
       }
      }
     }catch{}
    }
    const key=urls.slice().sort().join('\n')
    let existing=Object.entries(sharesData).find(([,v])=>Array.isArray(v.urls)&&v.urls.slice().sort().join('\n')===key)
    let id=existing?.[0]
    if(!id){
     id=crypto.randomBytes(6).toString('base64url')
     const items=(Array.isArray(p.items)?p.items:[]).slice(0,12).map(x=>({
      url:String(x.url||''),go:x.go?String(x.go):undefined,title:String(x.title||'').slice(0,220),
      shop:x.shop?String(x.shop).slice(0,80):null,price:Number(x.price)||0,img:x.img?String(x.img).slice(0,400):'',
      ean:x.ean?String(x.ean).slice(0,20):undefined,spec:x.spec?String(x.spec).slice(0,20):undefined,
      ram:Number(x.ram)||0,disk:Number(x.disk)||0,os:x.os?String(x.os).slice(0,40):undefined,
      type:x.type?String(x.type).slice(0,40):undefined,brand:x.brand?String(x.brand).slice(0,40):undefined,name:x.name?String(x.name).slice(0,80):undefined,
      single:Number(x.single)||0,multi:Number(x.multi)||0,condition:x.condition?String(x.condition).slice(0,40):'Por confirmar',
      source:x.source?String(x.source).slice(0,40):undefined,desc:String(x.desc||'').slice(0,300)
     }))
     sharesData[id]={urls,items,created:Date.now()}
     saveShares()
    }
    res.setHeader('Content-Type','application/json')
    return res.end(JSON.stringify({id,url:shareUrl(id)}))
   }catch{res.statusCode=400;return res.end('Invalid JSON')}
  })
  return
 }
 if(req.method==='GET'&&/^\/share\/[A-Za-z0-9_-]{4,24}$/.test(pathname)){
  const id=pathname.slice(7),entry=sharesData[id]
  if(!entry){res.statusCode=404;return res.end('Not found')}
  res.setHeader('Content-Type','application/json')
  return res.end(JSON.stringify(entry))
 }
 if(pathname==='/export.js')return sendBody(req,res,'text/javascript',fs.readFileSync('export.js'))
 if(pathname==='/icons.js')return sendBody(req,res,'text/javascript',fs.readFileSync('icons.js'))
 if(/^\/brand\/[a-z0-9]+$/.test(pathname)){let f='node_modules/simple-icons/icons/'+pathname.slice(7)+'.svg';res.setHeader('Content-Type','image/svg+xml');return res.end(fs.existsSync(f)?fs.readFileSync(f):fs.existsSync(f.replace('simple-icons','simple-icons-legacy'))?fs.readFileSync(f.replace('simple-icons','simple-icons-legacy')):'')}
 if(req.url.startsWith('/img?')){let u=new URLSearchParams(req.url.slice(5)).get('u')||'';if(!/^https:\/\/[^/]+\//.test(u)||/^https:\/\/(localhost|127\.|10\.|192\.168\.)/.test(u)){res.statusCode=400;return res.end()}
 fetch(u,{signal:AbortSignal.timeout(8000)}).then(async r=>{let b=Buffer.from(await r.arrayBuffer());if(!r.ok||b.length>4e6||!/^image\//.test(r.headers.get('content-type')||'')){res.statusCode=404;return res.end()}res.setHeader('Content-Type',r.headers.get('content-type'));res.end(b)}).catch(()=>{res.statusCode=504;res.end()});return}
 if(req.url.startsWith('/specs?')){let ids=new URLSearchParams(req.url.slice(7)).get('ids')?.split(',').slice(0,40)||[],d=specs().data,o={};for(let id of ids)if(d[id])o[id]=d[id].g.concat([['_desc',[['d',d[id].d||'']]]]);return sendBody(req,res,'application/json',Buffer.from(JSON.stringify(o)))}
 if(/^\/ir\/[\w%.-]+\/[\w%.-]+$/.test(pathname)){
  const page='https://poupando.pt/p/'+pathname.slice(4),hit=shopLinks.get(page),go=u=>{res.statusCode=302;res.setHeader('Location',u);res.end()}
  if(hit&&Date.now()-hit.at<3600000)return go(hit.url)
  fetch(page,{headers:{'User-Agent':UA},signal:AbortSignal.timeout(6000)}).then(async r=>{
   const url=r.ok&&poupandoShop(await r.text())
   if(url){if(shopLinks.size>5000)shopLinks.clear();shopLinks.set(page,{url,at:Date.now()})}
   go(url||page)
  }).catch(()=>go(page))
  return
 }
 if(pathname==='/cats')return sendBody(req,res,'application/json',Buffer.from(JSON.stringify(catSubs())))
 if(pathname==='/manifest.webmanifest')return sendBody(req,res,'application/manifest+json',Buffer.from(JSON.stringify({name:'Radar',short_name:'Radar',lang:'pt-PT',start_url:'/',scope:'/',display:'standalone',background_color:'#ffffff',theme_color:'#00765c',icons:[192,512].map(n=>({src:'/app-icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any maskable'}))})))
 if(/^\/app-icon-(180|192|512)\.png$/.test(pathname)){res.setHeader('Content-Type','image/png');res.setHeader('Cache-Control','public, max-age=86400');return res.end(fs.readFileSync('docs'+pathname))}
 if(pathname==='/api'){
  const cat=new URLSearchParams(req.url.split('?')[1]).get('cat')
  if(cat&&cat!=='portateis'){
   if(!CATS.includes(cat)){res.statusCode=404;return res.end('Unknown category')}
   const gz=catPayload(cat);res.setHeader('Content-Type','application/json');res.setHeader('Vary','Accept-Encoding')
   if(!/\bgzip\b/i.test(req.headers['accept-encoding']||''))return res.end(zlib.gunzipSync(gz))
   res.setHeader('Content-Encoding','gzip');return res.end(gz)
  }
  const p=apiPayload();res.setHeader('Content-Type','application/json')
  if(/\bgzip\b/i.test(req.headers['accept-encoding']||'')){res.setHeader('Content-Encoding','gzip');res.setHeader('Vary','Accept-Encoding');return res.end(p.gz)}
  return res.end(p.raw)
 }
 sendBody(req,res,'text/html;charset=utf-8',fs.readFileSync('index.html'))
}).listen(Number(process.env.PORT)||4187,process.env.HOST||'127.0.0.1')
