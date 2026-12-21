const assert=require('node:assert/strict'),verify=require('./stock.cjs')
const url='https://www.globaldata.pt/portatil-hp-15-fd1030np-15.6-ultra-7-155h-24gb-ddr5-1tb-intel-arc-graphics-fhd/C84XZEAAB9.html'
function check(msg,buy,state){
 let x={url,shop:'Globaldata',stock:'Em stock'}
 verify(x,`<link rel="canonical" href="${url}"><script type="application/ld+json">{"@type":"Product","offers":{"availability":"https://schema.org/${state}"}}</script><div class="js-product-availability-container"><span class="product-availability-message">${msg}</span></div><div class="js-availability-add-to-cart" data-notbuyable="${!buy}"><button class="add-to-cart">Adicionar</button></div>`)
 return x.stock
}
assert.equal(check('Esgotado',false,'OutOfStock'),'Sem stock')
assert.equal(check('Esgotado',true,'InStock'),'Sem stock')
assert.equal(check('Em stock',false,'InStock'),'Por confirmar')
assert.equal(check('Em stock',true,'OutOfStock'),'Sem stock')
assert.equal(check('Em stock',true,'InStock'),'Em stock')
