import {jsPDF} from 'jspdf'
import {autoTable} from 'jspdf-autotable'
const clean=s=>String(s||'—').replace(/[″“”]/g,'"').replace(/[′’]/g,"'").replace(/[\u00a0\u202f]/g,' ').replace(/[^\x20-\xff€–—]/g,' ')
// Uma só tabela: a página alarga com o número de modelos em vez de partir em blocos.
// images: dataURL (jpeg) por modelo, ou null.
// nome do separador aberto; nos testes não há página
const nome=()=>globalThis.brandCat?.textContent||'Portáteis'
export function comparison(table,models,images=[]){
 const n=models.length,W=Math.max(842,170+n*140),H=595,colW=(W-56-142)/n
 const pdf=new jsPDF({orientation:'landscape',unit:'pt',format:[W,H],compress:true})
 pdf.setProperties({title:'Radar '+nome()+' · Comparação'})
 const lines=[...table.rows].slice(1,-1).filter(row=>!row.classList.contains('note'))
 const stamp=new Date().toLocaleString('pt-PT')
 const heading=['Característica',...models.map((x,i)=>(i+1)+'. '+clean(lines[0].cells[i+1].textContent))]
 const body=[
  [{content:'Foto',styles:{fontStyle:'bold'}},...models.map(()=>({content:'',styles:{minCellHeight:92}}))],
  [{content:'Loja',styles:{fontStyle:'bold'}},...models.map(x=>({content:/^https:\/\//.test(x.go||x.url)?'Ver em '+clean(x.shop||'loja')+'  >':'—',styles:{textColor:[0,105,82],fontStyle:'bold'}}))],
  ...lines.slice(1).filter(row=>row.cells[0].textContent!=='Loja').map(row=>row.classList.contains('grp')
   ?[{content:clean(row.cells[0].textContent),colSpan:n+1,styles:{fillColor:[232,241,239],textColor:[11,88,74],fontStyle:'bold'}}]
   :[row.cells[0],...[...row.cells].slice(1,1+n)].map(c=>({content:clean(c.textContent),styles:c.classList.contains('winner')?{fillColor:[218,243,232],textColor:[0,96,72],fontStyle:'bold'}:{}})))
 ]
 autoTable(pdf,{head:[heading],body,theme:'plain',margin:{top:56,left:28,right:28,bottom:34},styles:{fontSize:8.6,cellPadding:3.3,textColor:[31,48,62],valign:'middle'},headStyles:{fillColor:[11,88,74],textColor:255,fontSize:10,cellPadding:6},alternateRowStyles:{fillColor:[243,247,247]},columnStyles:Object.fromEntries(heading.map((_,i)=>[i,i?{cellWidth:colW}:{cellWidth:142,fontStyle:'bold'}])),rowPageBreak:'avoid',
  didDrawCell({cell,column,row,section}){
   if(section!=='body'||!column.index||row.index>1)return
   const x=models[column.index-1]
   if(row.index===0){const img=images[column.index-1];if(img){const s=Math.min(cell.width-12,cell.height-8);try{pdf.addImage(img,'JPEG',cell.x+(cell.width-s)/2,cell.y+(cell.height-s)/2,s,s)}catch{}}else{pdf.setTextColor(150,165,170).setFontSize(8).text('sem foto',cell.x+cell.width/2,cell.y+cell.height/2,{align:'center'})}}
   else if(/^https:\/\//.test(x.go||x.url))pdf.link(cell.x,cell.y,cell.width,cell.height,{url:x.go||x.url})
  },
  willDrawPage(){pdf.setFillColor(255,255,255).rect(0,0,W,H,'F')
   pdf.setTextColor(17,52,48).setFont('helvetica','bold').setFontSize(16).text('Radar '+nome()+'   /   Comparação',28,30)
   pdf.setFontSize(9).setFont('helvetica','normal').text(stamp+'   ·   '+n+' modelos',W-28,30,{align:'right'})
  }})
 for(let i=1;i<=pdf.getNumberOfPages();i++){
  pdf.setPage(i);pdf.setFont('helvetica','normal').setFontSize(8).setTextColor(78,98,105)
  pdf.text('Preços sem portes. Confirma o stock na loja. Valores em falta são assinalados com um traço.',28,H-18)
  pdf.text(i+' / '+pdf.getNumberOfPages(),W-28,H-18,{align:'right'})
 }
 return pdf
}
