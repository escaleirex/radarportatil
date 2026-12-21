const fs=require('fs'),assert=require('node:assert/strict')
let html=fs.readFileSync(process.argv[2]||'index.html','utf8')
let read=Function(html.slice(html.indexOf('function screenInches'),html.indexOf('function enrich'))+';return screenInches')()
for(let [s,n] of [['14"',14],['14.0”',14],['14,0″',14],['14\'\'',14],['14 polegadas',14],['14-inch',14],['35,6 cm (14″)',14],['35,6 cm OLED',14],['14.5″',14.5],['SSD/14 (Teclado Espanhol)',14],['14-HY0025NP',null],['AMD Ryzen 7 14 cores',null],['ASUS Zenbook 14 UX 14.5" OLED',14.5]])assert.equal(read({title:s}),n,s)
fetch('http://127.0.0.1:4187/api').then(r=>r.json()).then(({rows})=>{
 let n=0,extra=0
 for(let x of rows){let v=read(x);if(v===14){n++;let t=[x.title,x.screen,x.refresh,x.detail,x.desc,x.name].join(' ').replace(/[″”]/g,'"');if(!/\b14(?:[.,]0+)?\s*(?:"|''|polegadas)/i.test(t))extra++}}
 console.log({n,extra})
})
