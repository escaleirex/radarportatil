const fs=require('fs'),{load}=require('cheerio'),exec=require('util').promisify(require('child_process').execFile)
let out=fs.existsSync('scores.json')?require('./scores.json'):{}
;(async()=>{for(let name of new Set(require('./offers.json').rows.map(x=>x.name).filter(Boolean))){
if(out[name])continue
let link='https://technical.city/en/cpu/'+name.replace(/^(AMD|Intel) /,'').replaceAll(' ','-')
try{let $=load((await exec('curl',['-fsSL','--max-time','10',link])).stdout),b={link}
$('h4').each((i,e)=>{let key={'Passmark':'pass','Geekbench 6.4 Single-Core':'gs','Geekbench 6.4 Multi-Core':'gm'}[$(e).text().trim()]
if(key)b[key]=+$(e).parent().text().split('Samples:')[0].trim().match(/\d+$/)?.[0]})
if(b.pass||b.gs){out[name]=b;fs.writeFileSync('scores.tmp',JSON.stringify(out));fs.renameSync('scores.tmp','scores.json')}}catch{}
await new Promise(r=>setTimeout(r,650))
}})()
