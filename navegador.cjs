// Lojas que só abrem num browser normal: lê as listagens públicas em um separador de fundo do Ardia, uma loja de cada vez.
// Uso: node navegador.cjs [host,...]. Precisa do Ardia aberto (no servidor, sem ecrã: serviço ardia-headless); se aparecer uma verificação anti-robô, larga essa loja.
const fs=require('fs'),{execFile}=require('child_process'),{classify,plausible,writeCats,readCats,refurb}=require('./categorias.cjs'),{format,instrument}=require('./lojas.cjs')
const ARDIA=process.env.ARDIA_BIN||require('os').homedir()+'/.local/bin/ardia',TTL=8*3600000
const q=(sep='?page=')=>(u,n)=>n>1?u+(u.includes('?')?'&'+sep.slice(1):sep)+n:u
// item = caminho de um produto; lists = [listagem, kind?]; page = endereço da página n; pages = máximo por listagem
const SHOPS=[
 {shop:'Fnac Portugal',host:'www.fnac.pt',item:'/a\\d+|/mp\\d+',page:q('?PageIndex='),pages:6,lists:[['/musica/Musica-em-Vinil/s236','musica'],['/musica/Musica-Usados-Usados-e-Recondicionados/s292051','musica'],['/musica/Gira-Discos/Musica-em-Vinil/s573175'],['/Colunas-Hi-Fi/s1314727'],['/n1314725/Colunas-Bluetooth'],['/Todos-os-Auscultadores/s1314668'],['/n1314663/Auscultadores-Bluetooth'],['/informatica/Tablets/s58398'],['/informatica/iPad/s1114687'],['/telecomunicacoes/iPhone/s342556'],['/telecomunicacoes/Samsung-Galaxy/Todos-os-Telemoveis-e-Smartphones/s21688'],['/iPhones-Usados-e-Recondicionados/n1126078'],['/Smartphones-Android-Usados-e-Recondicionados/n1125917'],['/Televisores-Ver-Tudo/n20910'],['/informatica/Desktop/s2220'],['/Discos-Externos/n20866'],['/gaming/Todos-os-Jogos-e-Consolas-Usados-e-Recondicionados/s293502'],['/n1354401/Instrumentos-Musicais-Usados-e-Recondicionados','instrumentos'],['/n1126059/Ver-todos-Usados-Cozinha-e-Eletrodomesticos-Usados-e-Recondicionados']]},
 {shop:'El Corte Inglés',host:'www.elcorteingles.pt',item:'/A\\d+-',page:(u,n)=>n>1?u+n+'/':u,pages:5,lists:['tecnologia/telecomunicacoes/smartphones','tecnologia/informatica/tablets','tecnologia/informatica/desktops','tecnologia/informatica/monitores','tecnologia/informatica/teclados-ratos-e-tapetes','tecnologia/informatica/outros-acessorios/adaptadores-carregadores-e-cabos','tecnologia/som-e-imagem/tv-oled','tecnologia/som-e-imagem/tv-qled','tecnologia/som-e-imagem/barras-de-som','tecnologia/som-e-imagem/colunas-portateis','tecnologia/som-e-imagem/auriculares-e-auscultadores/auscultadores','tecnologia/som-e-imagem/auriculares-e-auscultadores/auriculares','brinquedos/lego','electrodomesticos/grandes-electrodomesticos','electrodomesticos/pequenos-electrodomesticos'].map(x=>['/'+x+'/']).concat([['/tecnologia/instrumentos-musicais/','instrumentos'],['/musica/','musica']])},
 {shop:'Muziker',host:'www.muziker.pt',item:'^/[a-z0-9-]{12,}$',page:q(),pages:10,lists:[['/discos-de-vinil-lp','musica'],['/cds-de-musica','musica'],...['guitarras','baixos','teclas','baterias','estudio','microfones','equipamento-de-dj','efeitos-para-guitarra'].map(x=>['/'+x,'instrumentos'])]},
 {shop:'CDGO',host:'cdgo.com',item:'/detalhe/',page:q(),pages:3,lists:['back-in-stock','ultimos-lancamentos','mais-vendidos-desta-semana','musica-portuguesa','selection-jazz','selecao-world-music','classical-music','k-pop-music','outlet','neste-natal-poupe-muito-oferecendo-mais'].map(x=>['/colecoes/'+x,'musica'])},
 {shop:'Toys"R"Us',host:'www.toysrus.pt',item:'/p/K',page:(u,n)=>u+'?q=%3Arelevance&page='+(n-1),pages:15,lists:[['/LEGO/c/LEGO'],['/Electr%C3%B3nicos/c/Kidults-Categorias-Electronicos'],['/Acess%C3%B3rios-Gaming/c/007004']]},
 {shop:'LEGO',host:'www.lego.com',item:'/pt-pt/product/',page:q(),pages:5,lists:['technic','star-wars','city','friends','ninjago','harry-potter','marvel','disney','creator-3-in-1','lego-icons','botanicals','duplo','speed-champions','minecraft','super-mario','architecture','ideas','art','classic','jurassic-world','sonic-the-hedgehog','animal-crossing','fortnite','dreamzzz','pokemon','minifigures','editions','gabbys-dollhouse'].map(x=>['/pt-pt/themes/'+x,'lego'])},
 {shop:'Madrid Hifi',host:'www.madridhifi.com',item:'^/(?:p/[^/]+|[a-z0-9-]*\\d[a-z0-9-]*)/$',page:q(),pages:5,lists:['guitarras','bajos','pedales-guitarra','baterias','pianos-digitales','teclados-portatiles','sintetizadores','controladores-teclados-midi','ukelele','samplers','viento','arco'].map(x=>['/instrumentos-musicales/'+x+'/','instrumentos']).concat([['/sonido/microfonos/','instrumentos'],['/equipamiento-dj/controladores-dj/','instrumentos'],['/equipamiento-dj/platos-dj/'],['/sonido/auriculares/']])}
]
// valores que não são o preço do artigo: portes, promoções "1LP=30€", outras ofertas, preço recomendado
const NOISE=/(?:portes|morada|entrega|env[ií]os?)\b[^€|]{0,30}€|\d ?(?:LP|CD)s?=\d+(?:,\d\d)? ?€|\d+ (?:novos?|usados?|recondicionados?|ofertas?)\b[^€|]{0,40}€|PVPR:?[^€|]{0,15}€/gi
// corre na página: cada produto é a ligação + o bloco mais pequeno à volta que tenha preço
const CARDS=`item=>{const R=new RegExp(item),NOISE=${NOISE},priced=e=>/\\d\\s?€|€\\s?\\d/.test((e.innerText||'').replace(/\\s+/g,' ').replace(NOISE,' ')),seen={}
 for(const a of document.querySelectorAll('a[href]')){
  if(!R.test(a.pathname)||a.host!==location.host)continue
  const s=seen[a.pathname]??={u:a.href.split(/[?#]/)[0],n:[]},img=a.querySelector('img')
  s.n.push(a.title||'',img?.alt||'',(a.innerText||'').replace(/\\s+/g,' ').trim());s.i??=img?.currentSrc||img?.dataset.src||undefined
  if(s.t)continue
  let e=a,k=0;while(e&&k<9&&!priced(e)){e=e.parentElement;k++}
  if(!e||k>8||e.innerText.length>900)continue
  s.i??=(e.querySelector('img')||{}).currentSrc
  const c=e.cloneNode(true);c.querySelectorAll('del,s,strike,[class*="old-price"],[class*="oldPrice"],[class*="price-old"],[class*="line-through"],[class*="strike"]').forEach(x=>x.remove())
  s.t=e.innerText.replace(/\\s+/g,' ').slice(0,600);s.p=(c.innerHTML===e.innerHTML?e.innerText:c.textContent).replace(/\\s+/g,' ').slice(0,900)
 }
 const cards=Object.values(seen).filter(s=>s.t)
 return {cards,stop:/just a moment|captcha|access denied|attention required/i.test(document.title)||!cards.length&&!!document.querySelector('iframe[src*="captcha"]')}}`
// scrollBy entre chavetas: em versões recentes devolve uma promessa que num separador escondido pode nunca acabar
const script=s=>`const s=${JSON.stringify({...s,lists:s.lists.map(([u,k])=>({k,urls:Array.from({length:s.pages},(_,i)=>'https://'+s.host+s.page(u,i+1))}))})},cards=${CARDS},all={};let note=''
return await withTab('about:blank',async p=>{
 out:for(const l of s.lists)for(const u of l.urls){
  await p.goto(u,{waitUntil:'domcontentloaded',timeout:25000}).catch(()=>{})
  for(let i=0;i<6;i++){await p.evaluate(()=>{scrollBy(0,innerHeight*2.5)}).catch(()=>{});await new Promise(r=>setTimeout(r,350))}
  const r=await p.evaluate(cards,s.item).catch(()=>null)
  if(r?.stop){note='verificação anti-robô, larguei a loja';break out}
  let fresh=0;for(const c of r?.cards||[])if(!all[c.u]){all[c.u]={...c,k:l.k,l:l.urls[0]};fresh++}
  if(!fresh)break
  await new Promise(r=>setTimeout(r,1500+Math.random()*1500))
 }
 return {note,cards:Object.values(all)}})`
const clean=x=>x.replace(/\s+/g,' ').trim()
function row(s,c){
 if(/esgotado|indispon[ií]vel|agotado|brevemente|em breve|fora de stock|pr[eé]-?(?:venda|encomenda)|avisar-me|sem stock/i.test(c.t))return null
 // sem o título ("iPhone 17 899 €") nem a nota ("4,8/5 € 26,80")
 const names=c.n.map(clean).filter(x=>x.length>5&&!/€|^primary$|adicionar|avalia/i.test(x)).sort((a,b)=>b.length-a.length),title=names[0]?.slice(0,200)
 if(!title)return null
 const nums=[...names.reduce((t,n)=>t.split(n).join(' | '),clean(c.p)).replace(NOISE,' | ').matchAll(/(?<![\/\d.,])(\d{1,3}(?:[ .\u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s?€(?!\s?\/\s?m)|€\s?(\d{1,3}(?:[ .]\d{3})*(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?)/g)].map(m=>(m[1]||m[2]).replace(/[\s\u00a0\u202f]/g,'')).map(x=>+(/[.,]\d{1,2}$/.test(x)?x.slice(0,x.search(/[.,]\d{1,2}$/)).replace(/[.,]/g,'')+'.'+x.match(/\d{1,2}$/)[0]:x.replace(/[.,]/g,''))).filter(x=>x>0)
 const price=/-\s?\d{1,2}\s?%/.test(c.t)?Math.min(...nums.slice(0,2)):nums[0]
 if(!Number.isFinite(price))return null
 let k
 if(c.k==='musica'){const f=format(title+' '+c.t.slice(0,300));k=f&&{cat:f[0],type:f[1]}}
 else if(c.k==='instrumentos'){const t=instrument(title);k=t&&{cat:'instrumentos',type:t}}
 else k=classify(c.k==='lego'?'LEGO '+String(c.l).split('/').pop().replace(/\b(?:lego|sets)-|-/g,' ').replace('dollhouse','')+' '+title:title)
 if(!k||!plausible(k,price))return null
 const used=refurb(title+' '+c.t),stock=/adicionar ao (?:cesto|carrinho)|\bdisponível\b/i.test(c.p)&&!/encomenda ao fornecedor/i.test(c.t)?'Em stock':'Por confirmar',seller=c.t.match(/Vendido por ([\w.&' -]{2,30})/i)?.[1]?.trim(),img=/^https:/.test(c.i||'')?c.i:''
 return {...k,shop:s.shop,title:k.cat==='lego'&&!/lego/i.test(title)?'LEGO '+title:title,brand:k.cat==='lego'?'LEGO':undefined,price,url:c.u,img,photos:img?[img]:[],desc:seller?'Vendido por '+seller:'',stock,condition:used==='Por confirmar'?used:c.k==='musica'?'Usado':used,checked:Date.now(),ttl:TTL,evidence:'Listagem pública da loja'+(stock==='Em stock'?' · disponível para compra':'')}
}
const ardia=(s,n)=>new Promise((ok,fail)=>{
 const f='tmp/navegador.'+s.host+'.'+n+'.js';fs.writeFileSync(f,script(s))
 execFile(ARDIA,['browse','script','--close','--timeout','10m','--out',f+'.out','-f',f],{maxBuffer:5e7,timeout:640000},(e,so,se)=>{
  if(e)return fail(Error((se||so||e.message).trim().slice(0,200)))
  try{ok(JSON.parse(fs.readFileSync(f+'.out','utf8')))}catch(x){fail(x)}
 })
})
// o Mac manda ao servidor os ficheiros de cada loja. .sync-target (fora do git): 1.ª linha "máquina:/pasta/do/radar", 2.ª opcional com o comando ssh
const send=s=>new Promise(done=>{
 const [target,ssh='ssh']=fs.existsSync('.sync-target')?fs.readFileSync('.sync-target','utf8').trim().split('\n'):[]
 const files=target?fs.readdirSync('imports/cat').filter(f=>f.endsWith('.'+s.host+'.json')).map(f=>'imports/cat/'+f):[]
 if(!files.length)return done('')
 execFile('rsync',['-tR','-e',ssh+' -o BatchMode=yes -o ConnectTimeout=10',...(process.env.SYNC_TEST?['-n']:[]),...files,target.replace(/\/?$/,'/')],{timeout:120000},(e,so,se)=>done(e?' · envio falhou: '+(se||e.message).trim().split('\n').pop().slice(0,120):' · enviado para o servidor'))
})
async function run(s){
 // o Ardia corta aos 10 minutos: no máximo 24 páginas de cada vez
 const map=new Map(readCats(s.host).filter(x=>Date.now()-x.checked<86400000).map(x=>[x.url,x])),size=Math.max(1,Math.floor(24/s.pages));let seen=0,done='nada',note=''
 for(let i=0;i<s.lists.length&&!note;i+=size)try{
  const r=await ardia({...s,lists:s.lists.slice(i,i+size)},i);note=r.note;seen+=r.cards.length
  for(const c of r.cards){const x=row(s,c);if(x)map.set(x.url,x);else map.delete(c.u)}
  if(map.size)done=writeCats(s.host,[...map.values()])
 }catch(e){note=e.message.split('<<<')[0].slice(0,120)}
 return s.shop+' ('+seen+' vistos): '+done+(note?' · '+note:'')+await send(s)
}
module.exports={SHOPS,row,send}
if(require.main===module){
 if(!fs.existsSync(ARDIA)){console.log('Navegador: Ardia CLI não disponível neste servidor, mantém os dados existentes.');process.exit(0)}
 fs.mkdirSync('tmp',{recursive:true})
 const only=process.argv[2]?.split(',')
 // em fila: guiões do Ardia ao mesmo tempo ficam à espera uns dos outros até esgotarem o tempo
 ;(async()=>{for(const s of SHOPS.filter(s=>!only||only.includes(s.host)))console.log(await run(s))})()
}
