const fs=require('fs'),{load}=require('cheerio'),get=require('util').promisify(require('child_process').execFile)
const shops=[['Clever','clever.com.pt',3300],['112 Computador','112computador.pt','433,684'],['Megaonline','megaonline.pt',37],['PCBEM','pcbem.pt',503]]
async function collect([shop,domain,id]){
 let out=[]
 for(let page=1;page<=40;page++){
 try{
 let url='https://'+domain+'/wp-json/wc/store/v1/products?category='+id+'&stock_status=instock&per_page=100&page='+page
 let a=JSON.parse((await get('curl',['-fsSL','--max-time','35',url],{maxBuffer:12e6})).stdout)
 if(!Array.isArray(a))break
 for(let p of a){
 let title=load(p.name).text(),price=Number(p.prices.price)/10**p.prices.currency_minor_unit
 if(!p.is_in_stock||p.is_on_backorder||!p.is_purchasable||p.prices.currency_code!=='EUR'||price<100||/^(capa|carregador|monitor|bolsa|mala|mochila|adaptador|bateria|suporte|kit|teclado)\b/i.test(title)||!p.add_to_cart?.text)continue
 let desc=load(p.short_description||'').text().replace(/\s+/g,' ').slice(0,420)
 out.push({ean:p.global_unique_id,shop,title,price,desc,url:p.permalink,img:p.images[0]?.src,photos:p.images.map(i=>i.src).slice(0,12),checked:Date.now(),evidence:'API da loja · disponível para compra, sem encomenda pendente',condition:/usado|recondicionado|seminovo|grade [ab]/i.test(title)?'Recondicionado':'Por confirmar'})
 }
 if(a.length<100)break
 await new Promise(r=>setTimeout(r,850))
 }catch(e){console.error(shop,page,e.message.slice(0,100));break}
 }
 fs.writeFileSync('imports/'+domain+'.tmp',JSON.stringify(out));fs.renameSync('imports/'+domain+'.tmp','imports/'+domain+'.json');console.log(shop,out.length)
}
Promise.all(shops.map(collect))
