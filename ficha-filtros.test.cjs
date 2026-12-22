const assert=require('node:assert/strict'),{facts}=require('./ficha-filtros.cjs')
const f=facts({g:[['Monitores',[['Tamanho de Ecrã','14 "'],['Taxa de Atualização','120 Hz'],['Resolução de Ecrã','2880 x 1800 pixels'],['Tipo de Painel','AMOLED'],['Touch Screen','Não']]],['Pesos e dimensões',[['Peso','1,23 kg']]],['Bateria',[['Capacidade de bateria','70 Wh']]],['Memória',[['RAM','32 GB']]],['Mídia de armazenamento',[['Capacidade total de SSDs','1 TB']]],['Software',[['Sistema Operativo','FreeDOS']]],['Gráficos',[['Placa gráfica discreta','Não'],['Modelo da placa gráfica discreto','Não disponível'],['Modelo da placa gráfica on-board','Intel Graphics']]],['Processador',[['Processador','Intel Core Ultra 7'],['Modelo de processador','355']]]]},s=>({name:s}))
assert.deepEqual(f,{inch:14,hz:120,res:'2880 × 1800',panel:'OLED',touch:'Não',kg:1.23,wh:70,ram:32,disk:1000,os:'Sem SO',dedicated:'Não',gpu:'Intel Graphics',cpu:'Intel Core Ultra 7 355',bench:{name:'Intel Core Ultra 7 355'}})
assert.equal(facts({g:[['Pesos e dimensões',[['Peso','980 g']]]]}).kg,.98)
assert.equal(facts({g:[['Gráficos',[['Modelo da placa gráfica discreto','NVIDIA GeForce RTX 5060']]]]}).dedicated,'Sim')
// ficha só com texto
assert.deepEqual(facts({d:'ecrã IPS WUXGA (1920 x 1200) de 14 polegadas a 144 Hz, pesa 1,38 kg'}),{hz:144,res:'1920 × 1200',panel:'IPS',kg:1.38})
assert.deepEqual(facts({}),{})
