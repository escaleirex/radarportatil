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
module.exports={facts}
