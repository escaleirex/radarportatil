// Importador automático de feeds oficiais de afiliados (Awin / Tradedoubler / CSV / CSV.gz).
// Configura os URLs dos feeds em feeds.json (ex.: Fnac PT, Worten PT, PcComponentes PT na Awin).
// Corre automaticamente de 30 em 30 min a partir do server.js; sem feeds ativos, termina sem fazer nada.
const fs=require('fs'),zlib=require('zlib')
const CONFIG='feeds.json'
const NOT_LAPTOP_ITEM=/\b(mochila|mala |mala$|bolsa|capa |funda|sleeve|carregador|bateria|adaptador|cabo |rato |mouse|teclado para|base |suporte|cooler|hub usb|docking|película|protetor|ecrã lcd|monitor |impressora|tinteiro|toner|cadeira|secretária|webcam|auscultadores|colunas|disco externo|ssd interno|memória ram|router|pendrive|tablet |ipad|galaxy tab|caneta|stylus|para portátil|para macbook|para laptop|desktop|mini pc|all[- ]in[- ]one|workstation|tower|imac|mac mini|mac studio|apple\s*care|protection plan|care\s*pack|contrato (?:estendido|extendido)|extended (?:service|warranty)|extens[ãa]o de garantia|danos acidentais|garantia|seguro)\b/i
const IS_LAPTOP=/\b(port[aá]til|macbook|chromebook|laptop|thinkpad|ideapad|vivobook|zenbook|omnibook|elitebook|probook|pavilion|victus|omen|legion|yoga|latitude|inspiron|xps|aspire|swift|nitro|predator|katana|stealth|cyborg|raider|zephyrus|surface laptop|galaxy book|matebook|expertbook|travelmate|thinkbook)\b/i

function parseCsvLine(line,sep=','){
 const res=[];let cur='',q=false
 for(let i=0;i<line.length;i++){
  const c=line[i]
  if(q){if(c==='"'&&line[i+1]==='"'){cur+='"';i++}else if(c==='"')q=false;else cur+=c}
  else{if(c==='"')q=true;else if(c===sep){res.push(cur);cur=''}else cur+=c}
 }
 res.push(cur);return res
}

function parseCsv(text){
 const lines=text.split(/\r?\n/).filter(Boolean)
 if(lines.length<2)return []
 const sep=(lines[0].match(/;/g)||[]).length>(lines[0].match(/,/g)||[]).length?';':','
 const hdr=parseCsvLine(lines[0],sep).map(h=>h.trim().toLowerCase())
 const rows=[]
 for(let i=1;i<lines.length;i++){
  const cols=parseCsvLine(lines[i],sep)
  const obj={};for(let j=0;j<hdr.length;j++)obj[hdr[j]]=cols[j]||''
  rows.push(obj)
 }
 return rows
}

;(async()=>{
 if(!fs.existsSync(CONFIG))return
 const feeds=JSON.parse(fs.readFileSync(CONFIG,'utf8')).filter(f=>f.enabled&&/^https:\/\//.test(f.url||''))
 if(!feeds.length)return
 for(const feed of feeds){
  try{
   const r=await fetch(feed.url,{signal:AbortSignal.timeout(60000)})
   if(!r.ok)throw Error('HTTP '+r.status)
   let buf=Buffer.from(await r.arrayBuffer())
   if(feed.url.endsWith('.gz')||(r.headers.get('content-encoding')||'').includes('gzip')||(buf[0]===0x1f&&buf[1]===0x8b)){
    try{buf=zlib.gunzipSync(buf)}catch{}
   }
   const rows=parseCsv(buf.toString('utf8'))
   const out=[],seen=new Set()
   for(const row of rows){
    const title=(row.product_name||row.title||row.name||'').replace(/\s+/g,' ').trim()
    const cat=(row.merchant_category||row.category_name||row.product_type||'').trim()
    const url=(row.aw_deep_link||row.merchant_deep_link||row.product_url||row.url||'').trim()
    const price=Number(String(row.search_price||row.store_price||row.price||'').replace(',','.').replace(/[^0-9.]/g,''))
    if(!title||!(price>=150)||!/^https:\/\//.test(url)||seen.has(url))continue
    if(NOT_LAPTOP_ITEM.test(title))continue
    if(!IS_LAPTOP.test(title)&&!/port[aá]t|laptop|notebook|macbook/i.test(cat))continue
    seen.add(url)
    const img=(row.merchant_image_url||row.aw_image_url||row.image_url||row.image||'').trim()
    const ean=(row.ean||row.gtin||row.upc||'').replace(/\D/g,'')
    const inStock=/^(1|true|yes|in.?stock|sim)$/i.test(String(row.in_stock||row.stock_status||'').trim())
    const outStock=/^(0|false|no|out.?of.?stock|não|nao)$/i.test(String(row.in_stock||row.stock_status||'').trim())
    out.push({
     shop:feed.shop,
     title,price,
     desc:(row.description||row.product_short_description||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,500),
     url,img,photos:img?[img]:[],
     ean:ean||undefined,
     mpn:row.mpn||row.model_number||undefined,
     stock:inStock?'Em stock':outStock?'Sem stock':'Por confirmar',
     condition:/recondicionado|refurbished|grade [ab]|usado/i.test(title+' '+(row.condition||''))?'Recondicionado':'Por confirmar',
     checked:Date.now(),
     evidence:'Feed oficial de afiliados ('+feed.shop+')'
    })
   }
   const slug=feed.shop.toLowerCase().replace(/[^a-z0-9]+/g,'-')
   const file='imports/awin-'+slug+'.json'
   fs.writeFileSync(file+'.tmp',JSON.stringify(out));fs.renameSync(file+'.tmp',file)
   console.log('Feed',feed.shop,out.length,'portáteis')
  }catch(e){console.error('Feed',feed.shop,'erro:',e.message)}
 }
})()
