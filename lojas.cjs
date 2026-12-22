// Lojas especializadas: vinis e CDs (Flur, Groovie), LEGO (Brincatoys) e instrumentos (Musifex).
// e dezenas de lojas com API aberta (APIS). Uso: node lojas.cjs apis [host]|discos|lego|musifex. Só entram artigos que a loja dá como disponíveis.
const fs=require('fs'),{load}=require('cheerio'),{UA,fold,sleep,classify,plausible,writeCats,readCats,refurb}=require('./categorias.cjs')
const TTL=5*3600000 // recolha de 3 em 3 horas: o stock vale até à seguinte
const get=url=>fetch(url,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(25000)})
const text=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/gi,' ').replace(/\s+/g,' ').trim()

const GENRES=[['Portuguesa',/portug|fado|cantautor/],['Brasil',/brasil|brazil|bossa|\bmpb\b|samba|tropicalia|forro/],['Jazz',/jazz|bop\b/],['Hip-hop',/hip[- ]?hop|\brap\b|beats/],['Soul e funk',/soul|funk|r&b|disco$|boogie/],['Reggae e dub',/reggae|\bdub\b|\bska\b|dancehall|rocksteady/],['Metal',/metal|doom|grind/],['Punk e hardcore',/punk|hardcore|new wave|no wave/],['Eletrónica',/electro|techno|house|ambient|idm|drum|jungle|synth|trance|breaks|downtempo|dubstep/],['Clássica e contemporânea',/classical|classica|contemporary|minimalism|modern comp/],['Experimental',/experimental|noise|avant|drone|improv|industrial/],['Bandas sonoras',/soundtrack|\bost\b|score|banda sonora/],['Blues e country',/blues|country/],['Folk e mundo',/folk|world|africa|latin|cumbia|afro|cuba/],['Pop',/\bpop\b/],['Rock e indie',/rock|indie|psych|kraut|shoegaze|garage|prog/]]
const genres=tags=>GENRES.filter(([,re])=>tags.some(t=>re.test(fold(t)))).map(g=>g[0])
// formato anunciado pela loja → separador e tipo; o resto (livros, DVD, roupa) fica de fora
function format(s){
 const t=fold(s)
 if(/\bbook\b|livro|dvd|shirt|\bbag\b|poster|magazine|revista/.test(t))return null
 if(/\bcds?\b|\d ?xcd|\dcd\b/.test(t))return ['cds',/box/.test(t)?'Caixa':/\b[2-9] ?x ?cd|\b[2-9]cd/.test(t)?'CD duplo ou mais':'CD']
 if(/\b7(?:"|''|”| ?inch)/.test(t))return ['vinis','Single 7″']
 if(/\b10(?:"|''|”| ?inch)/.test(t))return ['vinis','10″']
 if(/\b12(?:"|''|”| ?inch)/.test(t)&&!/\blp\b/.test(t))return ['vinis','Maxi 12″']
 if(/\bbox\b/.test(t))return ['vinis','Caixa']
 if(/\b[2-9] ?x? ?lp\b/.test(t))return ['vinis','LP duplo ou mais']
 if(/\blp\b|vinyl|vinil/.test(t))return ['vinis','LP']
 return null
}
// a Groovie vende muitos discos usados: só "Mint" (disco e capa) é novo
function groovie(b){
 const f=(k,next)=>b.match(new RegExp(k+':\\s*(.{1,60}?)\\s+(?:'+next+'):'))?.[1],media=f('MEDIA','SLEEVE'),sleeve=f('SLEEVE','TRACKLIST|COMMENTS|NOTES'),year=f('RELEASED','GENRE')?.slice(0,4),country=f('COUNTRY','RELEASED')
 return {condition:!media?'Por confirmar':/^mint/i.test(media)?'Novo':'Usado',desc:[year,country,media&&'disco '+media,sleeve&&'capa '+sleeve,f('STYLES','MEDIA')].filter(Boolean).join(' · ')}
}
// lojas de instrumentos: o nome do artigo decide o tipo (mesmos tipos da Musifex)
const INSTRUMENTS=[[null,/\b(?:livro|libro|partitura|metodo|t-?shirt|caneca|porta-?chaves|voucher|vale)\b/],['Acessórios de guitarra',/\b(?:palhetas?|puas?|capotraste|capo|afinador(?:es)?|(?:correia|alca|saco|estojo|suporte|funda|estuche|soporte|gig bag|case|stand|strap)\b.{0,30}\b(?:guitarra|baixo|bajo|guitar|bass|ukulele))\b/],['Acessórios de teclas',/\b(?:banco|banqueta|suporte|capa|saco|soporte|funda|stand|estojo)\b.{0,30}\b(?:piano|teclado|keyboard)s?\b/],['Baquetas e peles',/\b(?:baquetas?|peles?|parche|drumsticks?|vassourinhas)\b/],['Acessórios de bateria',/\b(?:pedal (?:de )?bombo|(?:suporte|saco|ferragens|soporte|funda|estojo)\b.{0,30}\b(?:bateria|prato|tarola|platos?|caixa))\b/],['Outros acessórios',/\bcable (?:jack|xlr|patch|de instrumento|midi)\b|^(?:suporte|saco|estojo|capa|cabo|soporte|funda|cable|estuche|adaptador|alimentador|transformador|estante|atril)\b/],['Cordas',/\b(?:cordas?|cuerdas?|strings)\b.{0,40}\b(?:guitarra|baixo|bajo|violino|violin|ukulele|violoncelo|\d{2,3}[- ]\d{2,3})|^(?:jogo|conjunto|juego) (?:de )?c(?:ord|uerd)as|^cordas?\b/],['Pedais e efeitos',/\b(?:pedal|pedais|pedaleira|pedalera|multi-?efeitos?|multiefectos?|overdrive|distorsao)\b/],['Amplificador',/\b(?:amplificador(?:es)?|combo|amplifier|cabeca de guitarra)\b/],['Controlador MIDI',/\b(?:controlador(?:es)?|controller)\b.{0,30}\b(?:midi|teclado|usb)|\bmidi\b.{0,20}\b(?:controlador|controller|teclado|keyboard)|\bmidi keyboard\b/],['DJ',/\b(?:dj|serato|rekordbox|traktor|cdj|ddj)\b/],['Interface de áudio',/\b(?:interfaces?|placa de som)\b/],['Mesa de mistura',/\b(?:mesas? de (?:mistura|som|mezclas)|misturador(?:es)?|mixer|mezclador(?:a|es)?)\b/],['Sistema sem fios',/\b(?:sistema (?:sem fios?|inalambrico)|wireless system|inalambrico)\b/],['Microfone',/\b(?:microfones?|microfonos?|microphone)\b/],['Monitor de estúdio',/\bmonitor(?:es)?\b.{0,30}\b(?:estudio|studio|ativos?|activos?|campo)/],['Coluna de palco',/\b(?:colunas?|subwoofer|altavoz|altavoces|altifalante)\b/],['Bateria digital',/\bbaterias? (?:eletronicas?|electronicas?|digita\w+)\b/],['Bateria acústica',/\b(?:baterias?|tarolas?|bombo|drum kit|drumset)\b/],['Pratos',/\b(?:pratos?|crash|hi-?hat|ride|splash|china|cymbals?)\b/],['Percussão',/\b(?:cajon|cajones|bongos?|congas?|djembe|pandeiretas?|pandeiros?|percus\w+|maracas|xilofone|metalofone|glockenspiel|handpan|adufe|shaker|cowbell)\b/],['Ukulele',/\buku?leles?\b/],['Tradicional',/\b(?:guitarra portuguesa|cavaquinhos?|bandolim|bandolins|braguesa|viola (?:campanica|amarantina|toeira|beiroa|da terra)|banjo|adufe|gaita de foles)\b/],['Baixo',/\bbaixos?\b|\bbajos?\b|\bbass\b/],['Guitarra',/\b(?:guitarras?|guitars?|telecaster|stratocaster|les paul|viola)\b/],['Acordeão e melódica',/\b(?:acordeao|acordeon|acordeoes|concertinas?|melodicas?|harmonicas?|armonicas?)\b/],['Arco e orquestra',/\b(?:violinos?|violin|violoncelos?|violoncello|contrabaixo|contrabajo|arco)\b/],['Sopro',/\b(?:flautas?|saxofones?|saxofon|clarinetes?|trompetes?|trompeta|trombones?|oboe|fagote|tuba|bocal|boquilha|palhetas de)\b/],['Piano digital',/\bpianos?\b/],['Sampler e caixa de ritmo',/\b(?:sampler|caixa de ritmos?|caja de ritmos|drum machine|groovebox)\b/],['Teclado e sintetizador',/\b(?:teclados?|sintetizador(?:es)?|synth\w*|orgao|organo)\b/]]
function instrument(title){
 const t=fold(title);let best=null
 for(const [type,re] of INSTRUMENTS){const i=t.search(re);if(i>=0&&(!best||i<best.i))best={i,type}}
 return best?.type||null
}
const SHOPIFY={
 discos:[
  {shop:'Flur',host:'www.flur.pt',path:'/products.json',row:(p,v)=>{const f=format(v.title);return f&&{cat:f[0],type:f[1],title:p.product_type+' · '+p.title,brand:p.product_type,label:p.vendor,genre:genres(p.tags||[])}}},
  {shop:'Groovie Records',host:'www.groovierecords.com',path:'/products.json',row:p=>{const b=text(p.body_html),m=b.match(/FORMAT:\s*(.{2,40}?)\s+(?:COUNTRY|RELEASED?|GENRE|YEAR|STYLE|CONDITION)\b/i)?.[1]||'',f=format(m+' '+p.product_type);return f&&{cat:f[0],type:f[1],title:p.vendor+' · '+p.title,brand:p.vendor,label:b.match(/LABEL:\s*(.{2,40}?)\s+CAT:/)?.[1],...groovie(b),genre:genres(p.tags||[])}}}
 ],
 lego:[{shop:'Brincatoys',host:'www.brincatoys.pt',path:'/collections/lego/products.json',row:p=>{const c=classify(/lego/i.test(p.title)?p.title:'LEGO '+p.title);return c?.cat==='lego'&&{...c,age:p.product_type?.match(/\+ ?(\d+) anos/)?.[1],pieces:text(p.body_html).match(/\b(\d{1,2}[. ]?\d{3}|\d{2,3}) peças/)?.[1].replace(/\D/g,''),title:/lego/i.test(p.title)?p.title:'LEGO '+p.title,brand:'LEGO'}}}]
}
function shopifyRows(s,products){
 const out=[]
 for(const p of products)for(const v of p.variants||[]){
  if(!v.available||!(+v.price>0))continue
  const r=s.row(p,v);if(!r)continue
  const photos=(p.images||[]).map(i=>i.src).filter(Boolean).slice(0,5)
  out.push({desc:text(p.body_html).slice(0,280),condition:refurb(p.title),...r,title:r.title.replace(/\s+/g,' ').trim(),shop:s.shop,price:+v.price,url:'https://'+s.host+'/products/'+p.handle+(p.variants.length>1?'?variant='+v.id:''),img:photos[0]||'',photos,ean:/^\d{12,13}$/.test(v.barcode||'')?v.barcode:undefined,stock:'Em stock',checked:Date.now(),ttl:TTL,evidence:'API pública da loja (Shopify) · disponível para compra'})
 }
 return out
}
// catálogo inteiro de uma loja Shopify; done = chegou ao fim, refused = a página de verificação chegou em vez do JSON
async function pull(s){
 const rows=[]
 for(let page=1;page<=60;page++){
  const r=await get('https://'+s.host+(s.path||'/products.json')+'?limit=250&page='+page)
  // a página de verificação do Shopify chega como HTML: não insistir, tenta no próximo ciclo
  if(!r.ok||!/json/.test(r.headers.get('content-type')||'')){console.log(s.shop+': pedido recusado na página '+page+' (HTTP '+r.status+')');return {rows,refused:true}}
  const {products=[]}=await r.json()
  rows.push(...shopifyRows(s,products))
  if(products.length<250)return {rows,done:true}
  await sleep(4000)
 }
 return {rows}
}
async function shopify(job){
 const map=new Map(readCats(job).filter(x=>Date.now()-x.checked<86400000).map(x=>[x.url,x]))
 let fresh=0
 for(const s of SHOPIFY[job]){
  const {rows,done}=await pull(s)
  // lista completa: o que desapareceu deixou de estar à venda
  if(done)for(const [u,x] of map)if(x.shop===s.shop)map.delete(u)
  for(const x of rows)map.set(x.url,x)
  fresh+=rows.length
 }
 if(!fresh)throw Error('nada recolhido, mantém dados anteriores')
 console.log(job+':',writeCats(job,[...map.values()]))
}

// Lojas com catálogo público completo (Shopify /products.json ou WooCommerce Store API), todas com preços em euros confirmados.
// kind: musica = vinis e CDs pelo formato; instrumentos = pelo nome; sem kind = classify() para todas as categorias.
const APIS=[
 ['shopify','Tek4life','www.tek4life.pt'],['shopify','iStore','www.istore.pt'],['shopify','GMS Store','www.gms-store.com'],['shopify','Toy Planet','toyplanet.pt'],['shopify','Brinquedos Online','www.brinquedosonline.pt'],['shopify','Versus Gamecenter','versusgamecenter.pt'],['shopify','Flama','www.flama-home.com'],['shopify','Dreame','pt.dreametech.com'],
 ['shopify','Keychron','keychron.pt'],['shopify','Akko','akkogear.eu'],['shopify','Inputgear','inputgear.de'],['shopify','UGREEN','eu.ugreen.com'],['shopify','Skullcandy','www.skullcandy.eu'],['shopify','Happy Plugs','happyplugs.com'],['shopify','Lenco','www.lenco.com'],['shopify','Blackview','store.blackview.hk'],['shopify','Minisforum','minisforumpc.eu',{def:{cat:'desktops',type:'Mini PC'},min:150}],
 ['shopify','Discos do Baú','discosdobau.pt',{kind:'musica'}],['shopify','Circus Network','www.circusnetwork.net',{kind:'musica'}],['shopify','Impericon','www.impericon.com',{kind:'musica'}],['shopify','Records on Vinyl','recordsonvinyl.nl',{kind:'musica'}],['shopify','Velvet Music','www.velvetmusic.nl',{kind:'musica'}],['shopify','Music On Vinyl','www.musiconvinyl.com',{kind:'musica',def:{cat:'vinis',type:'LP'},min:10}],['shopify','Radiation Records','shop.radiationrecords.net',{kind:'musica'}],
 ['shopify','Microfusa','microfusa.com',{kind:'instrumentos'}],['shopify','Woodbrass','woodbrass.com',{kind:'instrumentos'}],
 ['woo','Clever','clever.com.pt'],['woo','112 Computador','112computador.pt'],['woo','Megaonline','megaonline.pt'],['woo','PCBEM','pcbem.pt'],['woo','PC Central','pccentral.pt'],['woo','Império Multimédia','imperiomultimedia.pt'],['woo','Dream Toys','www.dreamtoys.pt'],['woo','Brickstore','brickstore.pt'],['woo','Bricks.pt','bricks.pt'],['woo','Brinka','www.brinka.com.pt'],['woo','Jocel','www.jocel.pt'],['woo','Geekom','www.geekom.es',{def:{cat:'desktops',type:'Mini PC'},min:150}],['woo','Pro-Ject','www.project-audio.com'],
 ['woo','Porto Calling','portocalling.com',{kind:'musica',def:{cat:'vinis',type:'LP'},pace:10000}],['woo','Clean Feed','cleanfeed-records.com',{kind:'musica'}],['woo','Optimal Records','www.optimal-records.de',{kind:'musica'}],['woo','Concerto','concerto.nl',{kind:'musica'}],
 ['woo','Intermúsica','intermusica.pt',{kind:'instrumentos',query:'&category=24,27'}]
].map(([api,shop,host,o])=>({api,shop,host,...o}))
const CAT_MAX=800 // shortcut: artigos por categoria e loja; subir se a página aguentar listas maiores
// títulos em inglês, castelhano e neerlandês → substantivos que o classify() conhece
const EN=[[/\balfombrillas?\b/g,'mousepad'],[/\btarjeta grafica\b/g,'placa grafica'],[/\bprocesador\b/g,'processador'],[/\bplaca base\b/g,'motherboard'],[/\bfuentes? de alimentacion\b/g,'fonte de alimentacao'],[/\bauriculares ?micro\b/g,'headset'],[/\bcargador(?:es)?\b/g,'carregador'],[/\bratinhos?\b/g,'rato'],[/\baltavo(?:z|ces)\b/g,'coluna'],[/\bmouse ?(?:pad|mat)s?\b/g,'mousepad'],[/\bkeyboards?\b/g,'teclado'],[/\bmice\b/g,'rato'],[/\b(?:dual |fast |wall |car |wireless |desktop )*chargers?\b|\bpower adapter\b/g,'carregador'],[/\bpower ?banks?\b/g,'powerbank'],[/\bcables?\b/g,'cabo'],[/\b(?:docking station|usb-c hub|usb hub|hubs?)\b/g,'dock'],[/\badapters?\b/g,'adaptador'],[/\b(?:head|ear)phones?\b|\bear ?buds?\b|\bin-?ears?\b|\bkoptelefoon\b|\bmomentum true wireless\b/g,'auriculares'],[/\bsoundbars?\b/g,'soundbar'],[/\b(?:loud)?speakers?\b|\bluidsprekers?\b/g,'coluna'],[/\bturntables?\b|\brecord players?\b|\bplatenspelers?\b|\bplattenspieler\b/g,'gira-discos'],[/\brugged (?:smart)?phones?\b/g,'smartphone'],[/\bmicrophones?\b/g,'microfone']]
const PARTS=/\b(?:case|stand|switch(?:es)?|key ?caps?|covers?|bags?|ear ?pads?|cushions?|ear ?tips?|replacement|spare|strap|sleeve|foam|stabilizers?|o-?rings?|lube|puller|gift card|barebones? kit|plate|belt|stylus|cartridge|needle|dust|screen protector|holder|mount|warranty|garantie|hoes|naald|scharnier|reinigings\w*|schoonmaak\w*|koffer|opbergsysteem|element voor|riem|accessoires?)\b/
// nomes de categoria das lojas que o classify() não conhece sozinhos
const HINT=[[/^memorias?$|^ddr ?\d$/,'memoria ram'],[/^torres?$|^atx\b|^caixas desktop$/,'caixa atx'],[/^coolers?\b|^cooling$|^dissipador/,'cooler'],[/^fontes$/,'fonte de alimentacao'],[/^(?:ecras?|camaras?.*|switches|access points?.*|expansao de rede|redes?|software|licencas|compativeis|volantes?|cockpits|pecas.*|repuestos|jogos.*|criancas?|brinquedos.*)$/,'jogo']]
// o que o título tem de dizer para acreditarmos na categoria da loja
const PROOF={desktops:/^(?!.*(?:\b(?:probook|elitebook|thinkpad|ideapad|vivobook|zenbook|latitude|extensa|aspire \w?\d|macbook)\b|\b1[3-7](?:[.,]\d)? ?(?:"|''|″|fhd))).*\b(?:ryzen|core|xeon|celeron|pentium|i[3579]|m\d|ci[3579]|cpu)\b.*\b\d+ ?[gt]b\b/,cabos:/\b(?:hdmi|displayport|usb\w*|sata|rj-?45|vga|dvi|molex|pcie|pci-e|lightning|thunderbolt|jack|coax\w*|utp|\d\+?\d?-pin)\b/,docks:/\b(?:usb|thunderbolt)\b/,consolas:/^(?!)/,'grandes-eletrodomesticos':/^(?!)/,televisoes:/\b\d\d ?(?:"|''|″|p\b|pol)/,monitores:/\b\d\d(?:[.,]\d)? ?(?:"|''|″|p\b|pol)/}
function fromHint(title,names){
 const found=new Map()
 for(const n of names){const w=words(n),c=classify(HINT.reduce((t,[re,to])=>re.test(t)?to:t,w));if(c===null)return null;if(c)found.set(c.cat,found.get(c.cat)||c)}
 found.size>1&&found.delete('desktops') // "Memórias > Desktop"
 const [c]=found.values();return found.size===1&&(!PROOF[c.cat]||PROOF[c.cat].test(fold(title)))?c:undefined
}
const words=s=>EN.reduce((t,[re,to])=>t.replace(re,to),fold(s))
function sort(s,title,hint,price){
 if(s.kind==='musica'){const f=format(title+' '+[hint].flat().join(' '));if(f)return {cat:f[0],type:f[1]}}
 else if(s.kind==='instrumentos'){const type=instrument(title);if(type)return {cat:'instrumentos',type};return null}
 else{
  const t=words(title);if(PARTS.test(fold(title))&&!/mousepad|nintendo switch/.test(t))return null
  const c=classify(t),h=c===undefined?fromHint(title,[hint].flat()):c;if(h||c===null)return h&&plausible(h,price)?h:null
 }
 return s.def&&price>=(s.min||0)&&!/\b(?:shirt|hoodie|cable|cabo|book|livro|gift|poster|bag|cds?|dvd|slipmat|adapter|ram|ssd)\b/.test(fold(title))?s.def:null
}
const wooRows=(s,list)=>list.map(p=>{
 const price=Number(p.prices?.price)/10**(p.prices?.currency_minor_unit??2),title=load(p.name||'').text().replace(/\s+/g,' ').trim(),hint=(p.categories||[]).map(c=>c.name).concat(s.kind==='musica'?(p.attributes||[]).flatMap(a=>(a.terms||[]).map(t=>t.name)):[]).map(x=>load(x).text())
 if(!(price>0)||p.prices.currency_code!=='EUR'||!p.is_in_stock||p.is_on_backorder||!p.is_purchasable||!/^https:/.test(p.permalink||''))return null
 const c=sort(s,title,hint,price);if(!c)return null
 const photos=(p.images||[]).map(i=>i.src).filter(Boolean).slice(0,3)
 return {...c,shop:s.shop,title,brand:c.cat==='lego'?'LEGO':p.brands?.[0]?.name||undefined,price,url:p.permalink,img:photos[0]||'',photos,desc:text(p.short_description).slice(0,160),ean:/^\d{12,13}$/.test(p.global_unique_id||'')?p.global_unique_id:undefined,stock:'Em stock',condition:refurb(title),checked:Date.now(),ttl:TTL,evidence:'API pública da loja (WooCommerce) · disponível para compra'}
}).filter(Boolean)
async function pullWoo(s){
 const rows=[]
 for(let page=1;page<=70;page++){
  const r=await get('https://'+s.host+'/wp-json/wc/store/v1/products?stock_status=instock&per_page=100&page='+page+(s.query||''))
  if(!r.ok||!/json/.test(r.headers.get('content-type')||'')){console.log(s.shop+': pedido recusado na página '+page+' (HTTP '+r.status+')');return {rows,refused:true}}
  const list=await r.json();rows.push(...wooRows(s,list))
  if(list.length<100)return {rows,done:true}
  await sleep(s.pace||3000)
 }
 return {rows}
}
async function apis(only){
 const list=APIS.filter(s=>!only||only.split(',').includes(s.host)),at=s=>{try{return fs.statSync('imports/cat/_subs.'+s.host+'.json').mtimeMs}catch{return 0}}
 const one=async s=>{
  const g=s.api==='woo'?s:{...s,row:(p,v)=>{const c=sort(s,p.title,s.kind==='musica'?p.product_type+' '+(p.variants.length>1?v.title:'')+' '+[p.tags].flat().join(' '):classify(words(p.product_type))===undefined?[p.tags].flat():p.product_type,+v.price);return c&&{...c,title:p.title+(p.variants.length>1&&v.title!=='Default Title'?' · '+v.title:''),brand:c.cat==='lego'?'LEGO':p.vendor,desc:text(p.body_html).slice(0,160),...(s.kind==='musica'?{genre:genres([p.tags].flat())}:{})}}}
  try{
   const {rows,done,refused}=await(s.api==='woo'?pullWoo(s):pull(g)),map=new Map(done?[]:readCats(s.host).map(x=>[x.url,x])),n={},seen=new Set()
   for(const x of rows){
    // variantes de cor ao mesmo preço contam como um só artigo
    const k=x.url.split('?')[0]+x.price;if(seen.has(k))continue
    seen.add(k);if((n[x.cat]=(n[x.cat]||0)+1)<=CAT_MAX)map.set(x.url,x)
   }
   if(rows.length)console.log(s.shop+':',writeCats(s.host,[...map.values()]))
   else console.log(s.shop+': nada para as nossas categorias')
   return refused
  }catch(e){console.log(s.shop+':',e.message)}
 }
 // o Shopify conta pedidos por IP em todas as lojas: uma de cada vez, a mais antiga primeiro, e pára se recusar
 const serial=async()=>{for(const s of list.filter(s=>s.api==='shopify').sort((a,b)=>at(a)-at(b))){if(await one(s))break;await sleep(4000)}}
 await Promise.all([serial(),...list.filter(s=>s.api==='woo').map(one)])
}

// Musifex (Odoo): listagens públicas de 100 artigos. A primeira categoria que mostra o artigo decide o tipo.
const MX=[['guitarra-e-baixo-guitarras-29','Guitarra'],['guitarra-e-baixo-baixos-30','Baixo'],['guitarra-e-baixo-amplificacao-para-guitarra-e-baixo-26','Amplificador'],['guitarra-e-baixo-efeitos-31','Pedais e efeitos'],['guitarra-e-baixo-cordas-32','Cordas'],['teclado-piano-digital-18','Piano digital'],['teclado-teclados-16','Teclado e sintetizador'],['teclado-controlador-midi-12','Controlador MIDI'],['teclado-caixa-de-ritmo-13','Sampler e caixa de ritmo'],['teclado-sampler-15','Sampler e caixa de ritmo'],['teclado-acordeao-14','Acordeão e melódica'],['teclado-melodicas-17','Acordeão e melódica'],['bateria-e-percussao-bateria-digital-34','Bateria digital'],['bateria-e-percussao-bateria-acustica-35','Bateria acústica'],['bateria-e-percussao-pratos-40','Pratos'],['bateria-e-percussao-percussao-37','Percussão'],['bateria-e-percussao-baquetas-e-outros-42','Baquetas e peles'],['bateria-e-percussao-peles-36','Baquetas e peles'],['tradicionais-ukuleles-325','Ukulele'],['tradicionais-9','Tradicional'],['arco-e-orquestra-8','Arco e orquestra'],['sopro-291','Sopro'],['estudio-interface-audio-70','Interface de áudio'],['estudio-monicao-64','Monitor de estúdio'],['audio-microfones-55','Microfone'],['audio-sistemas-sem-fio-58','Sistema sem fios'],['audio-mesas-de-mistura-60','Mesa de mistura'],['audio-dj-59','DJ'],['audio-colunas-61','Coluna de palco'],['estudio-5','Estúdio'],['guitarra-e-baixo-2','Acessórios de guitarra'],['bateria-e-percussao-3','Acessórios de bateria'],['teclado-1','Acessórios de teclas'],['audio-4','Som ao vivo'],['acessorios-6','Outros acessórios']]
const TWO=/^(?:adam hall|vic firth|quik lok|native instruments|audio[- ]technica|ernie ball|dunlop|jim dunlop|la bella|martin guitar|music man|sterling by|allen & heath|universal audio|warm audio|gator cases|on stage|k&m|electro[- ]harmonix|electro[- ]voice|toca percussion|latin percussion|gretsch drums|pro[- ]mark|teenage engineering|dave smith|tc electronic|tc helicon|antonio carvalho|big fat|pig hog|golden gate|hot rod|planet waves|jan ii|alhambra|la mancha|manuel rodriguez|paul reed|seymour duncan|line 6|walrus audio|old blood|two notes|hal leonard|dr strings|st\. ?blues|mark bass)\b/i
function musifexRows(html,type){
 const $=load(html)
 return $('.oe_product_cart').toArray().map(e=>{
  const a=$(e).find('a[itemprop=name]').first(),title=(a.attr('content')||a.text()).replace(/^\s*\[[^\]]*\]\s*/,'').replace(/\s+/g,' ').trim(),href=a.attr('href')?.split('?')[0],price=Math.round($(e).find('[itemprop=price]').first().text()*100)/100,img=$(e).find('img').attr('src'),tag=$(e).find('.o_ribbon').text()
  if(!title||!href||!(price>0)||/esgotad|descontinuad|indispon/i.test(tag))return null
  const store=/em loja/i.test(tag),photo=img?new URL(img,'https://musifex.pt').href:''
  return {cat:'instrumentos',type,shop:'Musifex',title,brand:title.match(TWO)?.[0]||(/^(?:guitarras?|baixo|piano|teclado|bateria|cabo|suporte|saco|estojo|banco|microfone|coluna|pedal|jogo|conjunto|kit|palheta|afinador)$/i.test(title.split(' ')[0])?undefined:title.split(' ')[0]),price,url:'https://musifex.pt'+href,img:photo,photos:photo?[photo]:[],stock:store?'Em stock':'Por confirmar',condition:refurb(title+' '+tag),checked:Date.now(),ttl:TTL,desc:'',evidence:store?'Listagem da loja · em loja e online':'Listagem da loja · só online, prazo por confirmar'}
 }).filter(Boolean)
}
async function musifex(){
 const map=new Map()
 let fails=0
 for(const [slug,type] of MX)for(let page=1;page<=40;page++){
  const r=await get('https://musifex.pt/shop/category/'+slug+(page>1?'/page/'+page:'')+'?ppg=100').catch(()=>null)
  await sleep(1500)
  if(!r?.ok){if(++fails>4)throw Error('Musifex: demasiados erros');break}
  const html=await r.text(),rows=musifexRows(html,type)
  for(const x of rows)if(!map.has(x.url))map.set(x.url,x)
  if(!html.includes('/'+slug+'/page/'+(page+1)))break
 }
 if(map.size<500)throw Error('Musifex: só '+map.size+' artigos, mantém dados anteriores')
 console.log('musifex:',writeCats('musifex',[...map.values()]))
}
module.exports={format,instrument,genres,shopifyRows,musifexRows,SHOPIFY,APIS,sort,wooRows}
if(require.main===module){
 const job=process.argv[2]
 if(job!=='musifex'&&job!=='apis'&&!SHOPIFY[job]){console.error('Uso: node lojas.cjs apis [host]|discos|lego|musifex');process.exit(1)}
 ;(job==='musifex'?musifex():job==='apis'?apis(process.argv[3]):shopify(job)).catch(e=>{console.error('lojas '+job+':',e.message);process.exit(1)})
}
