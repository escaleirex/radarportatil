// Fichas técnicas oficiais do Open Icecat (catálogo aberto) para portáteis sem ficha: por EAN ou pela referência do fabricante.
// Uso: node icecat.cjs [minutos]. Um pedido por segundo, só do que falta; pára ao primeiro 403/429 e volta a tentar os que não existem passados 14 dias.
const fs=require('fs'),{gtin,partCode}=require('./ficha-filtros.cjs'),{UA}=require('./categorias.cjs')
const FILE='icecat.json',USER=process.env.ICECAT_USER||'openIcecat-live',RETRY=14*86400000
// mesmos nomes das fichas do KuantoKusta, para filtros e comparação lerem as duas da mesma maneira
const NAMES={'Tamanho do ecrã na diagonal':'Tamanho de Ecrã','Resolução':'Resolução de Ecrã','Ecrã táctil':'Touch Screen','Tipo de painel':'Tipo de Painel','Taxa de atualização máxima':'Taxa de Atualização','Taxa máxima de atualização':'Taxa de Atualização','Família de processador':'Processador','Número de cores de processador':'Núcleos','Capacidade da memória incorporada':'RAM','Tipo de memória interna':'Tipologia','Sistema operativo instalado':'Sistema Operativo','Forma':'Formato','Cor do produto':'Cor','Memória de placa gráfica discreta':'Memória'}
function sheet(data){
 const g=(data.FeaturesGroups||[]).map(g=>[g.FeatureGroup.Name.Value.replace(/^Armazenamento$/,'Mídia de armazenamento'),g.Features.map(f=>{
  const n=f.Feature.Name.Value,v=String(f.PresentationValue);return [NAMES[n]||n,n==='Tamanho do ecrã na diagonal'?(v.match(/\(([\d.,]+)/)?.[1]||'')+' "':v]
 })]).filter(g=>g[1].length)
 const i=data.GeneralInfo||{}
 return g.length?{t:i.Title||'',d:String(i.SummaryDescription?.LongSummaryDescription||'').slice(0,1800),e:[].concat(i.GTIN||[]).map(String),g}:null
}
module.exports={sheet}
if(require.main===module)(async()=>{
 const end=Date.now()+(+process.argv[2]||25)*60000,out=fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE)):{}
 const save=()=>{fs.writeFileSync(FILE+'.tmp',JSON.stringify(out));fs.renameSync(FILE+'.tmp',FILE)}
 const {rows}=await(await fetch((process.env.RADAR||'http://127.0.0.1:'+(process.env.PORT||4187))+'/api')).json(),kk=fs.existsSync('specs.json')?JSON.parse(fs.readFileSync('specs.json')):{}
 const todo=new Set()
 // a Apple não está no catálogo aberto
 for(const x of rows)if(x.brand!=='APPLE'&&!kk[x.spec]?.g?.length&&!out[x.spec?.slice(2)]?.g)for(const k of [x.ean,...(kk[x.spec]?.e||[])].map(gtin).concat(partCode(x)))if(k&&!(out[k]?.g||Date.now()-out[k]?.miss<RETRY))todo.add(k)
 let n=0,ok=0,note='',fails=0
 for(const k of todo){
  if(Date.now()>end)break
  const [brand,code]=k.split(':'),q=code?'Brand='+encodeURIComponent(brand)+'&ProductCode='+encodeURIComponent(code):'GTIN='+k.padStart(13,'0')
  try{
   const r=await fetch('https://live.icecat.biz/api?UserName='+USER+'&Language=pt&'+q,{headers:{'User-Agent':UA},signal:AbortSignal.timeout(20000)})
   // 403 também aparece por marca restrita, com resposta própria em JSON
   const j=await r.json().catch(()=>null);n++
   if(r.status===429||r.status===403&&!j){note=' · recusado (HTTP '+r.status+')';break}
   if(r.status>=500)throw Error('HTTP '+r.status)
   const s=r.ok&&j?.data&&sheet(j.data);out[k]=s||{miss:Date.now()};if(s)ok++;fails=0
  }catch(e){if(++fails>4){note=' · '+e.message;break}}
  if(n%50===0)save()
  await new Promise(r=>setTimeout(r,1000))
 }
 save();console.log('Icecat: '+ok+' fichas em '+n+' pedidos, '+(todo.size-n)+' por ver'+note)
})().catch(e=>{console.error('Icecat:',e.message);process.exit(1)})
