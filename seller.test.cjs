const assert=require('node:assert/strict')
fetch('http://127.0.0.1:4187/api').then(r=>r.json()).then(({rows,errors})=>{
 assert(!rows.some(x=>x.shop==='KuantoKusta'))
 const sellers=rows.filter(x=>x.observed)
 assert(sellers.every(x=>x.shop&&x.price>0&&x.stock==='Por confirmar'))
 const known=rows.filter(x=>x.shop==='Bitcc'&&x.url.includes('/15769-'))
 console.log({stores:new Set(rows.map(x=>x.shop).filter(Boolean)).size,quotes:sellers.length,products:new Set(sellers.map(x=>x.url.split('#')[0])).size,errors:errors.length,bitcc:known.map(x=>[x.stock,x.price,x.name,x.ram,x.disk,x.multi])})
})
