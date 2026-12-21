// Recolha de ofertas de portáteis via agregador aberto Poupando.pt (Worten, PCDiga, Rádio Popular, CHIP7, NovoAtalho, Euronics, Chipman, Clickfiel...).
// Usa JSON público Next.js (/_next/data/<buildId>/...), sem browser nem bloqueios.
// Como vem de agregador, marca sempre o stock como "Por confirmar" (nunca inventa "Em stock").
const fs=require('fs')
const UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const FILE='imports/poupando.pt.json'
const SHOP_MAP={
 worten:'Worten',
 pcdiga:'PCDIGA',
 radiopopular:'Rádio Popular',
 globaldata:'Globaldata',
 novoatalho:'NovoAtalho',
 euronics:'Euronics',
 chip7:'CHIP7',
 chipman:'Chipman',
 clickfiel:'Clickfiel',
 auchan:'Auchan'
}
// Lojas que já têm recolha direta completa dedicada (não duplicar via agregador)
const SKIP_SHOPS=new Set(['darty'])
const NOT_LAPTOP_ITEM=/\b(mochila|mala |mala$|bolsa|capa |funda|sleeve|carregador|bateria|adaptador|cabo |rato |mouse|teclado para|base |suporte|cooler|hub usb|docking|dock |película|protetor|ecrã lcd|ecra lcd|display lcd|monitor |impressora|tinteiro|toner|cadeira|secretária|webcam|auscultadores|headset|colunas|microfone|disco externo|ssd interno|memória ram|router|pendrive|tablet |ipad|galaxy tab|redmi pad|xiaomi pad|lenovo tab|caneta|stylus|para portátil|para macbook|para laptop|caixa aberta.*acessório|garantia|extensão de garantia|seguro|apple\s*care|protection plan|care\s*pack|contrato (?:estendido|extendido)|extended (?:service|warranty)|danos acidentais|serviço|instalação|office 365|microsoft 365|antivírus)\b/i

async function getJson(u){
 const r=await fetch(u,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(15000)})
 if(r.status===403||r.status===429)return {_blocked:r.status}
 return r.ok?r.json():null
}

;(async()=>{
 const homeRes=await fetch('https://poupando.pt/c/tecnologia/portateis',{headers:{'User-Agent':UA},signal:AbortSignal.timeout(15000)})
 if(!homeRes.ok)throw Error('Poupando HTTP '+homeRes.status)
 const home=await homeRes.text()
 const ndM=home.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
 if(!ndM)throw Error('Poupando: sem __NEXT_DATA__')
 const bid=JSON.parse(ndM[1]).buildId

 const p1=await getJson(`https://poupando.pt/_next/data/${bid}/c/tecnologia/portateis.json?min=150&pagina=1`)
 if(!p1||p1._blocked)throw Error('Poupando: falha na página 1')
 const total=p1.pageProps?.result?.total||0
 const firstItems=p1.pageProps?.result?.produtos||[]
 const perPage=firstItems.length||24
 const pages=Math.min(100,Math.ceil(total/perPage))
 const products=[...firstItems]
 const seenIds=new Set(products.map(x=>x.id))

 for(let pg=2;pg<=pages;pg+=2){
  const batch=[]
  for(let k=pg;k<pg+2&&k<=pages;k++)batch.push(getJson(`https://poupando.pt/_next/data/${bid}/c/tecnologia/portateis.json?min=150&pagina=${k}`))
  const res=await Promise.all(batch)
  if(res.some(x=>x?._blocked)){console.log('Poupando: rate-limit detetado na listagem, a parar.');break}
  for(const j of res){
   for(const it of j?.pageProps?.result?.produtos||[]){
    if(!seenIds.has(it.id)){seenIds.add(it.id);products.push(it)}
   }
  }
  await new Promise(r=>setTimeout(r,450))
 }

 const candidates=products.filter(p=>p.nome&&p.precoMin>=150&&!NOT_LAPTOP_ITEM.test(p.nome))
 const out=[],seenUrl=new Set(),today=new Date().toISOString().slice(0,10)
 let blocked=0
 for(let i=0;i<candidates.length;i+=3){
  if(blocked>=3){console.log('Poupando: rate-limit detetado nos produtos, a parar.');break}
  const res=await Promise.all(candidates.slice(i,i+3).map(async p=>{
   const j=await getJson(`https://poupando.pt/_next/data/${bid}/p/${encodeURIComponent(p.id)}/${encodeURIComponent(p.slug)}.json`)
   if(j?._blocked){blocked++;return null}
   if(j)blocked=0
   return j?.pageProps?.p||null
  }))
  for(const pr of res){
   if(!pr||!Array.isArray(pr.ofertas))continue
   for(const o of pr.ofertas){
    const slug=String(o.loja||'').toLowerCase()
    if(SKIP_SHOPS.has(slug)||o.disponivel===false)continue
    const shop=SHOP_MAP[slug]||o.lojaNome
    const price=Number(o.preco||0)
    const url=String(o.url||'').split('?utm_')[0]
    if(!shop||!(price>=150)||!/^https:\/\//.test(url)||seenUrl.has(shop+'|'+url))continue
    seenUrl.add(shop+'|'+url)
    const title=String(o.nome||pr.nome||'').replace(/\s+/g,' ').trim()
    if(!title||NOT_LAPTOP_ITEM.test(title))continue
    const cond=/recondicionado|refurbished|outlet|caixa aberta|grade [ab]|usado/i.test(title)?'Recondicionado':'Por confirmar'
    out.push({
     shop,
     title,
     price,
     desc:'Preço listado via Poupando.pt. Confirma disponibilidade e variante na loja.',
     url,
     img:pr.imagem||'',
     photos:pr.imagem?[pr.imagem]:[],
     ean:pr.gtin?String(pr.gtin).replace(/\D/g,''):undefined,
     stock:'Por confirmar',
     condition:cond,
     source:'Poupando',
     observed:(o.atualizado||'').slice(0,10)||today,
     checked:Date.now(),
     evidence:'Preço listado via Poupando.pt · confirmar stock na loja'
    })
   }
  }
  await new Promise(r=>setTimeout(r,350))
 }

 if(out.length<50)throw Error('Poupando: recolha curta ('+out.length+'), mantém dados anteriores')
 fs.writeFileSync(FILE+'.tmp',JSON.stringify(out));fs.renameSync(FILE+'.tmp',FILE)
 const byShop={}
 for(const x of out)byShop[x.shop]=(byShop[x.shop]||0)+1
 console.log('Poupando',out.length,'ofertas:',JSON.stringify(byShop))
})().catch(e=>{console.error('Poupando erro:',e.message);process.exit(1)})
