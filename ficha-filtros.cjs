// resumo da ficha técnica (specs.json) com os campos que os filtros de portáteis usam
const num=s=>parseFloat(String(s||'').replace(',','.'))||undefined
const yes=s=>s==='Sim'?'Sim':s==='Não'?'Não':undefined
const gb=s=>num(s)&&num(s)*(/TB/i.test(s)?1000:1)
const within=(n,lo,hi)=>n>=lo&&n<=hi?n:undefined
const panelOf=s=>s.match(/AMOLED|OLED|Mini[- ]?LED|\bIPS|\bW?VA\b|\bTN\b/i)?.[0].toUpperCase().replace('AMOLED','OLED').replace(/MINI[- ]?LED/,'MINI-LED')
function facts(sheet,identify=()=>({})){
 const o={},g={}
 for(const [section,list] of sheet.g||[])for(const [k,v] of list)(g[section]??={})[k]??=v
 const m=g.Monitores||{},p=g.Processador||{},v=g['Gráficos']||{},w=g['Pesos e dimensões']||{},b=g.Bateria||{},a=g['Mídia de armazenamento']||{},d=sheet.d||''
 o.inch=within(num(m['Tamanho de Ecrã']),9,19)
 o.hz=within(num(m['Taxa de Atualização'])||num(d.match(/\b(\d{2,3})\s*Hz\b/i)?.[1]),48,600)
 const r=(m['Resolução de Ecrã']||d).match(/\b(\d{4})\s*[x×]\s*(\d{3,4})\b/i)
 if(r)o.res=r[1]+' × '+r[2]
 o.panel=panelOf(m['Tipo de Painel']||'')||panelOf(d)
 o.touch=yes(m['Touch Screen'])||(/ecr[ãa] t[áa]c?til|touch ?screen/i.test(d)?'Sim':undefined)
 o.kg=within(num(w.Peso)/(/\d\s*g\b/i.test(w.Peso||'')?1000:1),.6,6)||within(num(d.match(/\b([0-4][.,]\d{1,3})\s*kg\b/i)?.[1]),.6,5)
 o.wh=within(num(b['Capacidade de bateria']),20,110)||within(num(d.match(/\b(\d{2,3})\s*Wh\b/i)?.[1]),20,110)
 o.hours=within(num(b.Autonomia),2,40)
 o.ram=gb(g['Memória']?.RAM);o.disk=gb(a['Capacidade total de SSDs']||a['Memória Interna'])
 const os=g.Software?.['Sistema Operativo']||''
 o.os=/^(não|sem sistema|free ?dos|eshell)/i.test(os)?'Sem SO':/^windows/i.test(os)?'Windows':/^mac ?os/i.test(os)?'macOS':/^chrome ?os/i.test(os)?'ChromeOS':/linux|ubuntu/i.test(os)?'Linux':undefined
 const dedicated=v['Modelo da placa gráfica discreto'],real=dedicated&&!/não disponível/i.test(dedicated)
 o.dedicated=real?'Sim':yes(v['Placa gráfica discreta']);o.integrated=yes(v['Placa gráfica on-board'])
 o.gpu=real?dedicated:v['Modelo da placa gráfica on-board']
 o.convertible=/^convert|^convers/i.test(g.Design?.Formato||'')?'Sim':undefined
 const cpu=[p.Processador,p['Modelo de processador']].filter(Boolean).join(' ').replace(/[™®]/g,'').replace(/^Apple [MA] (?=[MA]\d)/,'Apple ').replace(/\b(i[3579]) (?=\d)/,'$1-')
 if(cpu){o.cpu=cpu;o.bench=identify(/^Apple/.test(cpu)?'MacBook '+(/A18/.test(cpu)?'Neo ':'')+cpu:cpu);if(!o.bench.name)delete o.bench}
 for(const k in o)if(!o[k])delete o[k]
 return o
}
// títulos que não são portáteis (o KuantoKusta mistura desktops e workstations na categoria)
const NOT_LAPTOP=/\b(tower|workstation|thinkstation|mini[ -]?pc|mac ?mini|mac ?studio|imac|all[- ]in[- ]one|aio|barebone|nuc|chromebox|thinkcentre|optiplex|prodesk|elitedesk|ideacentre|z[12] (?:mini|tower|sff)|(?:replacement|lcd) (?:lcd )?screen|lid assembly|desktop(?! replacement)|monitor|computador de secret[aá]ria|apple\s*care|protection plan|care\s*pack|contrato (?:estendido|extendido)|extended (?:service|warranty)|extens[ãa]o de garantia|danos acidentais|garantia (?:estendida|extendida|adicional)|hp care|lenovo premier|dell prosupport|asus perfect warranty)\b/i
const {classify}=require('./categorias.cjs')
// discos "portáteis", consolas, memórias, tablets e leitores de música também dizem "portátil" e "GB"
const notLaptop=t=>NOT_LAPTOP.test(t)||['discos','consolas'].includes(classify(t)?.cat)||/^\W*(?:[\w-]+ [–-] )?(?:ssd|mem[oó]ria|disco)\b|\bssd extern|galaxy tab\b|hi-?res port[aá]til|reprodutor|reproductor/i.test(t)
const gtin=e=>/^\d{12,14}$/.test(e||'')?String(e).replace(/^0+/,''):null
// referência do fabricante (a que o Icecat conhece)
const PART={LENOVO:/\b(?:2[01]|8[0-3])[A-Z0-9]{6}[A-Z]{2}\b/,HP:/\b(?=[A-Z]*\d)(?=\d*[A-Z])[0-9A-Z]{5}(?:EA|ET|AA|PA|UA|AT)\b/,ACER:/\bNX\.[A-Z0-9]{5}\.[A-Z0-9]{3}\b/,ASUS:/\b90N[A-Z][A-Z0-9]{4}-?M[A-Z0-9]{5}\b/,MSI:/\b9S7-[A-Z0-9]{6}-[A-Z0-9]{3,4}\b/,MICROSOFT:/\b[A-Z0-9]{3}-\d{5}\b/}
function partCode(x){const c=PART[x.brand]&&(x.title+' '+(x.mpn||'')+' '+x.url.split('#')[0].split('/').pop().replace(/-/g,' ')).toUpperCase().match(PART[x.brand])?.[0];return c?x.brand+':'+c:null}
// nome completo da configuração no título (15-FC0118NP, 14AGP11-934, F1504VA-54CHDAB1, AL15-32P-C802)
function modelCode(t){return t.toUpperCase().match(/\b(?:1\d[A-Z]?-[A-Z]{2}\d{4}N[A-Z]|\d{2}[A-Z]{3}\d{1,2}[A-Z]?-\d{2,3}|[A-Z]{1,3}\d{3,4}[A-Z]{1,3}-[A-Z0-9]{5,}|[A-Z]{1,4}\d{2}-\d{2}[A-Z]?-[A-Z0-9]{4})\b/)?.[0]||null}
// o mesmo MacBook só muda em memória e disco: chip e tamanho chegam para o resto
function macKey(x){
 if(!/macbook/i.test(x.title))return null
 const chip=x.title.match(/\bM\d(?: (?:Pro|Max))?\b|\bA18\b/i)?.[0].toUpperCase(),inch=x.title.match(/\b1[3-6](?:[.,]\d)?(?=\s*(?:["″”'’|(]|pol|inch|-inch|$))/i)?.[0].slice(0,2)
 const line=/\bneo\b/i.test(x.title)?'neo':/\bair\b/i.test(x.title)?'air':/macbook pro/i.test(x.title)?'pro':null
 return chip&&line&&(line==='neo'||inch)?['mac',line,chip,line==='neo'?'':inch].join(' ').trim():null
}
// características publicadas pela Apple nos modelos que já não têm ficha nas fontes
const air=(inch,res,kg,wh)=>({inch,res,hz:60,panel:'IPS',touch:'Não',kg,wh}),pro=(inch,res,kg)=>({inch,res,hz:120,panel:'MINI-LED',touch:'Não',...(kg&&{kg})})
const MACS={'mac air M1 13':air(13.3,'2560 × 1600',1.29,49.9),'mac pro M1 13':air(13.3,'2560 × 1600',1.4,58.2),'mac pro M2 13':air(13.3,'2560 × 1600',1.38,58.2)}
for(const m of [2,3,4]){MACS['mac air M'+m+' 13']=air(13.6,'2560 × 1664',1.24,m===4?53.8:52.6);MACS['mac air M'+m+' 15']=air(15.3,'2880 × 1864',1.51,66.5)}
for(const m of [1,2,3,4])for(const v of ['',' PRO',' MAX'])if(v||m>2){MACS['mac pro M'+m+v+' 14']=pro(14.2,'3024 × 1964',v?0:1.55);if(v)MACS['mac pro M'+m+v+' 16']=pro(16.2,'3456 × 2234')}
// fichas de um mesmo MacBook → valor que pelo menos 60% delas confirmam
function agree(list){
 const o={}
 for(const k of ['inch','res','hz','panel','touch','kg','wh','dedicated','integrated','gpu']){
  const m=new Map(),v=list.map(f=>f[k]).filter(Boolean);for(const x of v)m.set(x,(m.get(x)||0)+1)
  const best=[...m].sort((a,b)=>b[1]-a[1])[0];if(best&&best[1]>=v.length*.6)o[k]=best[0]
 }
 return o
}
module.exports={notLaptop,facts,gtin,partCode,modelCode,macKey,MACS,agree}
