const {load}=require('cheerio')
function product($){
 for(const el of $('script[type="application/ld+json"]').get()){
  try{const p=JSON.parse($(el).text());if(p['@type']==='Product')return p}catch{}
 }
 return {}
}
module.exports=function verify(x,raw){
 const $=load(raw),p=product($),o=p.offers||{},state=o.availability?.split('/').pop()
 let yes=false,no=['OutOfStock','SoldOut'].includes(state),evidence='',limited=false
 let canonical=$('link[rel=canonical]').attr('href')
 let same=canonical&&decodeURI(new URL(canonical,x.url).pathname)===decodeURI(new URL(x.url).pathname)
 let specs={}
 $('tr').each((i,e)=>{let k=$(e).find('th').text().trim();if(k)specs[k]=$(e).find('td').text().trim()})
 $('.characteristic-group').each((i,e)=>specs[$(e).find('.designation').text().trim()]=$(e).find('.value').text().trim())
 let pick=r=>Object.entries(specs).find(([k])=>r.test(k))?.[1]
 let weight=pick(/^peso$/i)||'',wh=pick(/capacidade da bateria/i)||'',hours=pick(/autonomia|duração da bateria/i)||''
 let number=t=>+t.match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(',','.')||undefined
 if(/kg/i.test(weight))x.kg=number(weight)
 if(/Wh/i.test(wh))x.wh=number(wh)
 if(/\bh|horas/i.test(hours))x.hours=number(hours)
 x.touch=pick(/^ecrã t[áa]ct?il$|^ecrã tátil$/i)
 x.color=pick(/^cor principal$|^cor do produto$/i)
 x.screen=pick(/^resolução( do ecrã)?$/i)?.replace(/(\d),(\d{3})/g,'$1$2')
 x.refresh=pick(/refresh rate|taxa de atualização/i)
 let graphic=pick(/modelo da placa gráfica/i)
 if(/integrador|integrada/i.test(graphic)){x.integrated='Sim';x.dedicated='Não'}
 if(x.shop==='Globaldata'){
  let msg=$('.js-product-availability-container .product-availability-message').map((i,e)=>$(e).text().trim()).get().filter(t=>!/^Loja /i.test(t))
  no||=msg.some(t=>/esgotado|sem stock|indisponível/i.test(t))
  yes=same&&['InStock','LimitedAvailability'].includes(state)&&msg.length&&msg.every(t=>/^(?:[1-9]\d* )?em stock$/i.test(t))&&$('.js-availability-add-to-cart[data-notbuyable=false] button.add-to-cart:not([disabled])').length
  limited=state==='LimitedAvailability'||msg.some(t=>/^\d/.test(t))
  evidence=msg[0]
 }else if(x.shop==='Rádio Popular'){
  let msg=$('.product-container__stock .message-stock:not(.d-none)').first().text().trim()
  no=/esgotado|indisponível|sem stock/i.test(msg)
  yes=same&&/^Entrega em \d/i.test(msg)&&$('.buy.visible[data-add2cart]:not(.disabled):not([disabled])').length
  evidence=msg
 }else if(x.shop==='Tek4life'){
  let status=$('.status-stock[data-stock-status]').first().attr('data-stock-status')
  no||=status==='out-of-stock'
  yes=same&&state==='InStock'&&status==='in-stock'&&o['@id']?.includes(new URL(x.url).search)&&$('.product-form__submit:not([disabled])').length
  evidence='Variante disponível para compra'
 }else if(x.shop==='MisterPC'){
  evidence=$('#entrega_texto_stock').first().text().trim()
  yes=state==='InStock'&&/Em stock\s+[1-9]/i.test(evidence)&&$('.prodbuy:not([disabled])').length
 }
 if(yes&&Number(o.price)>0)x.price=Number(o.price)
 x.stock=no?'Sem stock':yes?(limited?'Stock limitado':'Em stock'):'Por confirmar'
 x.checked=Date.now()
 x.evidence=yes&&!no?evidence:''
 return $
}
