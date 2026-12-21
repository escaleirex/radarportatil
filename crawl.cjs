const fs=require('fs'),{load}=require('cheerio'),exec=require('util').promisify(require('child_process').execFile)
const sleep=n=>new Promise(r=>setTimeout(r,n))
const shops={'Dex':'dex1','iSolutions':'iso','Stock In':'st2','Shopinpex':'17','ElectroAlem':'27','Funky Smart':'fun','Oportunidade 24':'o24','MEO Loja Online':'cat24','You Get':'yg'}
const read=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8'):''
async function crawl([shop,id]){
 const file='imports/map'+id+'.json',old=JSON.parse(read(file)||'[]'),map=new Map(old.map(x=>[x.url,x]))
 const source=read('tmp/maps/'+id)||read('tmp/'+id)
 let urls=[...new Set(source.includes('<loc>')?[...source.matchAll(/<loc>(?:<!\[CDATA\[)?(https[^\]< \n]+)/g)].map(m=>m[1]):source.split('\n'))].filter(u=>/^https:/.test(u)&&!/(?:capa-|bolsa-|carregador-|bateria-|mala-|mochila-|suporte-|teclado-para|monitor-portatil|refrigerador|consola-|acessorios|\/en\/|\/es\/|\/fr\/|adaptador-|pelicula-|powerbank|cabo-|protector-|dock-|coluna-|impressora-)/i.test(u)&&(/\/comprar\/pcs\//.test(u)||(/portatil-|macbook|ideapad|vivobook|zenbook|thinkpad|probook|elitebook/i.test(u)&&/\d(?:gb|tb)|ssd|ryzen|intel|ultra-\d|macbook-(?:air|pro|neo)/i.test(u))))
 if(['dex1','iso','st2'].includes(id))urls=[...new Set(source.split('\n').filter(u=>u.startsWith('https://')&&!/mochila|adaptador|carregador|capa-|bolsa-|mala-/i.test(u)))]
 let cursor=+(read('tmp/offset'+id)||0)%Math.max(1,urls.length)
 let batch=urls.slice(cursor).concat(urls.slice(0,cursor)).slice(0,55)
 let refresh=old.filter(x=>x.stock!=='Sem stock').map(x=>x.url).slice(-80)
 const save=()=>{fs.writeFileSync(file+'.tmp',JSON.stringify([...map.values()].filter(x=>Date.now()-x.checked<86400000)));fs.renameSync(file+'.tmp',file)}
 let fail=0,n=0
 for(let url of new Set([...batch,...refresh])){
 try{
 let raw=(await exec('curl',['-fsSL','--max-time','14',url],{maxBuffer:9e6})).stdout
 let $=load(raw),p
 for(let e of $('script[type*=ld]').get()){try{let b=JSON.parse($(e).text());if(b['@type']==='Product'){p=b;break}}catch{}}
 let ps=JSON.parse($('#product-details').attr('data-product')||'{}')
 if(!p&&ps.price_amount)p={name:$('h1').first().text(),description:$('#description').text(),image:$('meta[property="og:image"]').attr('content'),offers:{priceCurrency:'EUR',price:ps.price_amount,availability:ps.availability==='unavailable'?'/OutOfStock':ps.quantity>0?'/InStock':'unknown'}}
 if(!p&&$('h1').length&&$('[itemprop=price]').length&&$('[itemprop=availability]').length)p={name:$('h1').first().text(),image:$('meta[property="og:image"]').attr('content'),offers:{priceCurrency:'EUR',price:$('[itemprop=price]').first().attr('content'),availability:$('[itemprop=availability]').first().attr('href')||$('[itemprop=availability]').first().attr('content')}}
 if(p){
 let o=[p.offers].flat()[0],title=load(p.name).text(),img=[p.image].flat()[0]
 if(o?.priceCurrency==='EUR'&&+o.price>=120&&!/^(capa|mala|bolsa|mochila|adaptador|carregador|monitor|impressora|suporte|kit|coluna|projetor|bateria|base |teclado)/i.test(title)){
 let disabled=/OutOfStock|SoldOut|BackOrder/.test(o.availability),yes=/\/InStock$/.test(o.availability)
 $('script,style,footer,nav,header').remove()
 let body=$('body').text().replace(/\s+/g,' '),main=body.slice(Math.max(0,body.indexOf($('h1').first().text().trim())),body.length).slice(0,1800)
 let positive=$('button.product-form__add-button:not([disabled]):not([aria-disabled=true])').filter((i,e)=>/añadir al carrito/i.test($(e).text())).length>0||/em stock|adicionar ao carrinho|comprar agora|disponível para entrega|disponível online|add to cart/i.test(main)&&!/esgotado|indisponível|sem stock|notifique-me|avise-me|por encomenda/i.test(main)
 if(ps.quantity!=null){if(+ps.quantity<=0)positive=false;else if($('#add-to-cart-or-refresh button.add-to-cart:not([disabled])').length)positive=true}
 if(/esgotado|indisponível/i.test($('#product-availability').text()))disabled=true
 map.set(url,{shop,url,title,condition:/semi.?novo|recondicionado|reacondicionado|usado/i.test(title)?'Recondicionado':'Por confirmar',price:+o.price,img:img?new URL(img.url||img,url).href:'',desc:load(String(p.description||'')).text().replace(/\s+/g,' ').slice(0,360),stock:disabled?'Sem stock':yes&&positive?'Em stock':'Por confirmar',checked:Date.now(),evidence:'Ficha de produto e disponibilidade publicada pela loja'})
 }}
 fail=0
 }catch{if(++fail>=3)break}
 if(++n%5===0)save()
 await sleep(1100)
 }
 save();fs.writeFileSync('tmp/offset'+id,String(cursor+batch.length));console.log(shop,map.size)
}
Promise.all(Object.entries(shops).filter(([k,id])=>process.argv.length===2||process.argv.slice(2).includes(id)).map(crawl))
