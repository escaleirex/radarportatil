const assert=require('node:assert/strict'),fs=require('fs'),{classify,IDS,poupandoRows,poupandoShop,forretasList,forretasFnac}=require('./categorias.cjs')
const cases=[
 ['Capa para Samsung Galaxy Tab A11',null],['Suporte de Mesa para 1 Monitor 12-27',null],['Comando DualSense PS5',null],['Portátil Gigabyte Gaming A16',null],
 ['Pokémon Legends: Z-A - Nintendo Switch',undefined],["Let's Sing 2025 + 2 Microfones - PS5",null],['Smart Clock Xiaomi',undefined],
 ['iMac | 24" | 2026 | M6 | 512GB SSD','desktops/All-in-one'],['Mini PC APPLE Mac mini M6','desktops/Mini PC'],['HP Omen 35L GT16 | 2 TB SSD','desktops/Torre'],
 ['Smartphone XIAOMI Redmi 17 4G (6.99\'\')','telemoveis/Smartphone'],['Apple iPhone 13 - 128GB','telemoveis/Smartphone'],['Telemóvel Nokia 3210','telemoveis/Telemóvel'],
 ['Tablet Lenovo Tab One 8.7"','tablets/'],['Smart TV Philips 65\'\' OLED','televisoes/'],['Box Android Xiaomi TV Box S',null],['AOC MONITOR IPS 24"','monitores/'],
 ['Clear Tune Monitors CE220 Clear In-Ear Monitor','fones/In-ear'],['Audibax AHP-100P Monitor Personal in-ear Pasivo','fones/In-ear'],['Auriculares True Wireless Apple AirPods','fones/In-ear'],['AURICULAR OPPO ENCO CLIP2','fones/In-ear'],['Auscultadores Gaming Razer Kraken','fones/Headset'],['Auscultadores Sony WH-1000XM4','fones/Auscultadores'],
 ['Coluna Bluetooth JBL Flip','colunas/Coluna'],['Soundbar LG S20','colunas/Soundbar'],['Gira-Discos Sony PS-LX310BT','gira-discos/'],
 ['Consola Nintendo Switch 2 + Mario Kart World','consolas/Nintendo'],['Consola Portátil Asus ROG Ally X | 1TB SSD','consolas/PC portátil'],['Consola Portátil Retro My Arcade','consolas/Retro e outras'],
 ['Caixa Corsair 3000D Airflow Branca (ATX) (Vidro Temperado)','componentes/Caixa'],['SSD KINGSTON KC600 (512 GB)','componentes/Disco interno'],['Bateria Green Cell para Portátil HP','componentes/Peça de portátil'],
 ['Disco Externo SSD Sandisk Extreme 1TB','discos/SSD externo'],['Disco Externo Seagate 2TB','discos/Disco rígido externo'],
 ['Carregador + Cabo USB-C Samsung 45W','carregadores/Parede e secretária'],['Powerbank Xiaomi 20000mAh com Cabo','carregadores/Powerbank'],['Cabo USB-C para HDMI Monitor 2m','cabos/Cabo'],['Adaptador RJ45 para USB-C','cabos/Adaptador'],
 ['Caixa de Distribuição HDMI 3 Portas','cabos/Adaptador'],['Hub USB-C 7 em 1','docks/Hub'],['Docking Station Lenovo USB-C','docks/Dock'],['Webcam CREATIVE Live','webcams/'],['Microfone HyperX QuadCast 2','microfones/'],
 ['Frigorífico Combinado de Encastre AEG OSC6D181ES','grandes-eletrodomesticos/Frigorífico'],['Máquina de Lavar Loiça Encastre TEKA DFI46740','grandes-eletrodomesticos/Lavar loiça'],['Lava-loiça TEKA Stylo 1C',null],['Máquina de Lavar e Secar Roupa LG','grandes-eletrodomesticos/Lavar e secar roupa'],['Máquina de Lavar Roupa HOTPOINT 8 kg','grandes-eletrodomesticos/Lavar roupa'],['Máquina de Secar Roupa LG 9 kg','grandes-eletrodomesticos/Secar roupa'],['Placa de Indução CATA IB 6403E2','grandes-eletrodomesticos/Placa'],['Micro-ondas Combinado LG','grandes-eletrodomesticos/Micro-ondas'],['Mini Forno MOULINEX 19 L','pequenos-eletrodomesticos/Mini forno'],['Filtro para Aspirador DREAME',null],['Base de Montagem p/ Máquina de Lavar Roupa',null],['Aspirador Robot Xiaomi c/ Base de Autolimpeza','pequenos-eletrodomesticos/Aspirador robot'],['Coluna de Ar Quente Rowenta','pequenos-eletrodomesticos/Aquecimento'],['Ventoinha de Mesa UFESA','pequenos-eletrodomesticos/Ventoinha'],['Ventoinha Corsair 120mm RGB','componentes/Refrigeração'],['Processador de Alimentos Bosch','pequenos-eletrodomesticos/Robot de cozinha'],['Máquina de Café de Cápsulas Delta Q','pequenos-eletrodomesticos/Máquina de café'],['Café em Grão DELONGHI Kimbo',null],['Ferro de Engomar Tefal','pequenos-eletrodomesticos/Ferro'],['Conjunto de 2 Escovas de Dentes Bambu',undefined],['Escova de Dentes Elétrica Oral-B iO','pequenos-eletrodomesticos/Higiene oral'],['Secador de Cabelo Dyson','pequenos-eletrodomesticos/Cabelo'],
 ['Rato Gaming Logitech G502 Hero','perifericos/Rato'],['Teclado Mecânico Razer BlackWidow PT','perifericos/Teclado'],['Conjunto Teclado e Rato Logitech MK270','perifericos/Teclado e rato'],['Teclado + Rato Gembird PT','perifericos/Teclado e rato'],['Apoio p/ Rato HyperX',null],['Tapete de Rato SteelSeries QcK XL','perifericos/Tapete de rato'],['Tapete de Banho Azul',null],['MOUSE: P.I. For Hire - PS5',undefined],
 ['LEGO Technic McLaren P1 42172','lego/Technic'],['Jogo PS5 LEGO Star Wars Skywalker Saga',null],['LEGO City Undercover - Nintendo Switch',null],['Piano Digital Yamaha P-145','instrumentos/Piano e teclado'],['Alimentador para Teclado Casio AD-95',null],['CD-R Verbatim 50 unidades',undefined],
]
for(const [t,want] of cases){const c=classify(t);assert.equal(c?c.cat+'/'+(c.type||''):c,want,t)}
// ficha com preços por loja dá uma linha por loja; sem ficha dá o mínimo agregado
const p={id:'g1',slug:'x',nome:'Webcam X',lojas:['worten','chip7'],precoMin:10,seen:1}
assert.deepEqual(poupandoRows([p]).map(x=>[x.shop,x.price,x.offers,x.stock]),[[null,10,2,'Por confirmar']])
const ficha=ofertas=>'<script id="__NEXT_DATA__" type="application/json">'+JSON.stringify({props:{pageProps:{p:{ofertas}}}})+'</script>'
assert.equal(poupandoShop(ficha([{preco:12,url:'https://w'},{preco:9,url:'https://x',disponivel:false},{preco:8,url:'http://y'},{preco:10,url:'https://c?utm_source=p'}])),'https://c')
assert.equal(poupandoShop('<html>'),undefined)
assert.deepEqual(poupandoRows([{...p,ofertas:[{shop:'Worten',price:12,url:'https://w'},{shop:'CHIP7',price:10,url:'https://c'}],detailAt:2}]).map(x=>[x.shop,x.price]),[['Worten',12],['CHIP7',10]])
// os separadores da página têm de coincidir com as categorias recolhidas
const ids=[...fs.readFileSync('index.html','utf8').matchAll(/^ \{id:'([a-z-]+)'/gm)].map(m=>m[1])
assert.deepEqual(ids.slice(1).sort(),IDS.slice().sort())
// lojas especializadas
const {format,genres,shopifyRows,musifexRows,SHOPIFY}=require('./lojas.cjs')
for(const [t,want] of [['LP','vinis/LP'],['2LP','vinis/LP duplo ou mais'],['12"','vinis/Maxi 12″'],['7"','vinis/Single 7″'],['CD / digipak','cds/CD'],['2xCD','cds/CD duplo ou mais'],['Book / Hardcover','null']])assert.equal(format(t)?.join('/')||'null',want,t)
assert.deepEqual(genres(['Bossa Nova','Vinyl','Techno']),['Brasil','Eletrónica'])
const flur=shopifyRows(SHOPIFY.discos[0],[{title:'Dawning',product_type:'Damon Locks',vendor:'IARC',handle:'dawning',tags:['Jazz'],images:[],variants:[{id:1,title:'LP',price:'25.50',available:true},{id:2,title:'CD',price:'15.00',available:false}]}])
assert.deepEqual(flur.map(x=>[x.cat,x.title,x.price,x.url]),[['vinis','Damon Locks · Dawning',25.5,'https://www.flur.pt/products/dawning?variant=1']])
const used=shopifyRows(SHOPIFY.discos[1],[{title:'Sextet',vendor:'A Certain Ratio',product_type:'Vinyl',handle:'s',tags:['Rock'],body_html:'<p>LABEL: Factory CAT: V1 TYPE: Vinyl FORMAT: Vinyl COUNTRY: Portugal RELEASED: 1982 GENRE: Rock STYLES: New Wave MEDIA: Very Good Plus (VG+) SLEEVE: Generic TRACKLIST: A1. Lucinda</p>',variants:[{id:1,title:'Default Title',price:'9',available:true}]}])[0]
assert.deepEqual([used.condition,used.desc,used.label],['Usado','1982 · Portugal · disco Very Good Plus (VG+) · capa Generic · New Wave','Factory'])
const card=tag=>'<form class="oe_product_cart"><a itemprop="name" content="[A-1] Adam Hall K3" href="/shop/k3-4?x=1"></a><span itemprop="price">1299.0000002</span><span class="o_ribbon">'+tag+'</span></form>'
assert.deepEqual(musifexRows(card('Em loja Online'),'Guitarra').map(x=>[x.title,x.brand,x.price,x.stock,x.url]),[['Adam Hall K3','Adam Hall',1299,'Em stock','https://musifex.pt/shop/k3-4']])
assert.equal(musifexRows(card('Online'),'Guitarra')[0].stock,'Por confirmar');assert.equal(musifexRows(card('Esgotado'),'x').length,0)
console.log('categorias ok')
// lojas com API aberta e fichas públicas
{
 const assert=require('assert'),{sort,wooRows}=require('./lojas.cjs'),{robots,slug,product,row,choose,SHOPS}=require('./fichas.cjs'),{classify,refurb}=require('./categorias.cjs')
 assert.equal(sort({},'UGREEN Nexode 65W USB-C Charger','',40).cat,'carregadores')
 assert.equal(sort({},'Keychron K2 Wireless Mechanical Keyboard','',90).cat,'perifericos')
 assert.equal(sort({},'Keychron keyboard case','',20),null)
 assert.deepEqual(sort({def:{cat:'desktops',type:'Mini PC'},min:150},'MINISFORUM UM750','',400),{cat:'desktops',type:'Mini PC'})
 assert.equal(sort({kind:'musica'},'Miles Davis - Kind Of Blue (2LP)','',30).type,'LP duplo ou mais')
 for(const [t,k] of [['Guitarra Elétrica Fender Player Stratocaster','Guitarra'],['Suporte para guitarra K&M','Acessórios de guitarra'],['Piano Digital Yamaha P-145','Piano digital'],['Baquetas Vic Firth 5A','Baquetas e peles'],['Livro de piano',undefined]])assert.equal(sort({kind:'instrumentos'},t,'',1)?.type,k,t)
 const woo={name:'Monitor LG 27&quot;',permalink:'https://a.pt/x',is_in_stock:true,is_purchasable:true,prices:{price:'19990',currency_minor_unit:2,currency_code:'EUR'}}
 assert.equal(wooRows({shop:'A'},[woo])[0].price,199.9)
 assert.equal(wooRows({shop:'A'},[{...woo,is_in_stock:false},{...woo,prices:{...woo.prices,currency_code:'GBP'}}]).length,0)
 assert.equal(classify('Microsoft Surface Book 3 13.5 Intel Core i5 8GB 256GB SSD'),null)
 for(const s of ['Lcd iPhone 13 Pro OLED','OtterBox Symmetry Clear iPhone 16','Vinil para Portátil/Tablet até 16','Touch iPad 2 - Preto'])assert.equal(classify(s)||null,null,s)
 assert.equal(classify('iPhone 17 256GB Lavanda').cat,'telemoveis')
 assert.equal(sort({},'iPhone 13 Pro','',20),null)
 assert.equal(classify('POP Figure Disney Mickey Mouse'),null)
 assert.equal(refurb('Nintendo Switch Lite Usada'),'Recondicionado')
 const ok=robots('User-agent: Bad\nDisallow: /\n\nUser-agent: *\nDisallow: /conta\nDisallow: /*?sort=\nAllow: /conta/ajuda\n')
 assert.deepEqual([ok('/x'),ok('/conta/1'),ok('/conta/ajuda'),ok('/a?sort=1')],[true,false,true,false])
 assert.equal(slug('https://a.pt/pt/cabos/cabo-usb-c-2m-123.html'),'cabo usb c 2m 123')
 const ld=(price,availability)=>'<script type="application/ld+json">'+JSON.stringify({'@type':'Product',name:'Monitor Samsung 27',image:'/a.jpg',offers:{price,priceCurrency:'EUR',availability}})+'</script>'
 const x=row({shop:'A'},'https://a.pt/monitor-samsung-27',ld('1.299,90','https://schema.org/InStock'))
 assert.deepEqual([x.cat,x.price,x.stock,x.img],['monitores',1299.9,'Em stock','https://a.pt/a.jpg'])
 assert.equal(row({shop:'A'},'https://a.pt/monitor-samsung-27',ld(100,'https://schema.org/OutOfStock')),null)
 assert.equal(row({shop:'A'},'https://a.pt/monitor-samsung-27',ld(100)).stock,'Por confirmar')
 assert.equal(product('<meta property="og:title" content="X | Loja"><meta property="product:price:amount" content="19.00"><div>Esgotado</div>').gone,true)
 assert.deepEqual(choose([['a','x'],['b','x'],['c','y']],{b:1}),['a','c'])
 assert.equal(new Set(SHOPS.map(s=>s.host)).size,SHOPS.length)
 const nav=require('./navegador.cjs').row,card=(n,t,k)=>nav({shop:'A'},{u:'https://a.pt/x',n:[n],t,p:t,k})
 assert.equal(card('LEGO Disney Classic - Stitch - 43296','TOP LEGO 52,49 € 69,99 € -25% DESC ADICIONAR AO CARRINHO').price,52.49)
 assert.equal(card('Smartphone Samsung Galaxy S26','Preço 1.299,99 € PVPR: 1.499,99 €').price,1299.99)
 assert.equal(card('iPhone 17 256GB','1 009 € Adicionar ao Cesto').price,1009)
 assert.equal(card('Fontaines D.C. - Dopamine Chamber (LP)','Disco de vinil 4,8/5 € 26,80 Disponível','musica').price,26.8)
 assert.equal(nav({shop:'LEGO'},{u:'https://a.pt/x',l:'https://www.lego.com/pt-pt/themes/technic',k:'lego',n:['Megacarro Koenigsegg'],t:'449,99 €',p:'449,99 €'}).type,'Technic')
 assert.equal(card('Coluna Bluetooth JBL Go 4','Coluna Em stock online Recebe numa morada a partir de 2,90 € Entregue a tempo do Natal'),null)
 assert.equal(card('Best of Ana Moura - LP','Vinil PROMOÇÃO 1LP=30€ | 2LP=49€ 31 € 1 novo desde 26,92 €','musica').price,31)
 assert.equal(card('LEGO Technic Ferrari','Ficará disponível em breve, a 4 de janeiro de 2027 269,99 €'),null)
 assert.equal(card('Apple iPhone 17','Apple iPhone 17 899 €').price,899)
 assert.equal(card('iPhone 17 256GB','1009 € Esgotado'),null)
}
console.log('lojas ok')
{
 const assert=require('node:assert/strict'),{classify}=require('./categorias.cjs'),{sort}=require('./lojas.cjs')
 const is=(t,w)=>{const c=classify(t);assert.equal(c?c.cat+'/'+c.type:c===null?'fora':undefined,w,t)}
 for(const t of ['VINHO TINTO FONTE DO NICO 0.75L','Antivírus Norton 360 Deluxe','Microsoft Windows 11 Home 64-bit PT','Hikvision Câmara Turret IP – Microfone','Arrefecedor Magnético para Telemóvel VENTION','Consola com 2 gavetas EVA carvalho','Monitor de temperatura, humidade e CO2','Cafeteira de brinquedo','Livro LEGO City','Switch TP-Link 5-Port Gigabit Desktop'])is(t,'fora')
 is('Monitor LG 27" com Colunas','monitores/undefined');is('PC PORTÁTIL RECONDICIONADO HP','fora')
 is('KIT 128GB (2x64GB) G.SKILL DDR5-6000MHz CL32','componentes/Memória RAM');is('Seasonic Focus GX-850W Modular V4 80+ Gold ATX 3.1','componentes/Fonte de alimentação')
 is('DI – AMD Pro Gaming – Ryzen 5 7600X, 16GB DDR4, 1TB SSD','desktops/Torre');is('Aspirador sem Saco Haier | 850 W | Bronze','pequenos-eletrodomesticos/Aspirador')
 const s={shop:'x'},h=(t,n,p=200)=>sort(s,t,n,p)?.cat
 assert.equal(h('G.Skill Ripjaws S5 6400',['Memórias','Desktop']),'componentes') // "Memórias > Desktop" não é um desktop
 assert.equal(h('DraftSight Premium',['Desktops']),undefined);assert.equal(h('Produto Qualquer',['Desktops']),undefined)
 assert.equal(h('Acer Veriton CI5-14400, 16GB, 512GB',['Computadores','Desktop']),'desktops');assert.equal(h('ALFOMBRILLA KROM KNOUT',['Acessórios','PC']),'perifericos')
 assert.equal(h('HP ProBook 640 G5 Intel Core i5 8GB SSD256GB 14″ W11 Pro',['Computadores','Desktops']),undefined)
 const {keep}=require('./categorias.cjs')
 assert.equal(keep('toyplanet.pt','grandes-eletrodomesticos',{title:'Frigorífico Mini',price:24}),false);assert.equal(keep('toyplanet.pt','lego',{title:'LEGO City',price:24}),true)
 assert.equal(keep('x','instrumentos',{title:'DEBUSSY - PIANO',type:'Piano digital',price:10}),false);assert.equal(keep('x','desktops',{title:'Página Inicial',price:900}),false)
 console.log('classificação ok')
}

{ // Forretas: só a oferta da Fnac, com link direto
 const offer=(shop,url,price)=>`<div class="grid-x"><h3>Coluna Bluetooth JBL 9.99€</h3>${shop} Disponível ${price} Portes <a onclick="stampGoogleTags('${shop}','x')" href="${url}">Ir</a></div>`
 const page=x=>'<h1>Coluna Bluetooth JBL Flip</h1><script type="application/ld+json">{"gtin13":"4548736146129","image":"https://i/a.jpg"}</script>'+x
 const r=forretasFnac(page(offer('Worten','https://www.worten.pt/a','20.00€')+offer('FNAC','https://www.fnac.pt/Coluna/a1?utm=1','1 039.90€')))
 assert.deepEqual([r.cat,r.shop,r.price,r.url,r.stock],['colunas','Fnac Portugal',1039.9,'https://www.fnac.pt/Coluna/a1','Por confirmar'])
 assert.equal(forretasFnac(page(offer('Worten','https://www.worten.pt/a','20.00€'))),null)
 assert.deepEqual(forretasList('<div class="card product-card"><a href="/p/1/a"><img data-remote="https://static.fnac-static.com/1.jpg"><div class="card product-card"><a href="/p/2/b"><img data-remote="https://worten.pt/1.jpg">'),['/p/1/a'])
 console.log('forretas ok')
}
