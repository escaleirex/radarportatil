// Categorias além dos portáteis: classificação por título e recolha para imports/cat/<categoria>.<fonte>.json.
// Uso: node categorias.cjs darty | poupando. O meo.cjs reutiliza classify() e writeCats().
const fs=require('fs')
const DIR='imports/cat',UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const IDS=['desktops','telemoveis','tablets','televisoes','monitores','fones','colunas','gira-discos','consolas','componentes','carregadores','cabos','docks','discos','webcams','microfones','perifericos','lego','vinis','cds','instrumentos','grandes-eletrodomesticos','pequenos-eletrodomesticos']
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim()
const sleep=n=>new Promise(r=>setTimeout(r,n))

// O substantivo que aparece primeiro no título decide ("Cabo para monitor" é cabo). Em empate ganha a regra mais acima.
// Categoria null = produto que não interessa (capas, suportes, jogos...).
const NOUNS=[
 [null,/^(?:pc portatil|flex\b.*|vinhos?|licor(?:es)?|cervejas?|azeites?|whisky|vodka|espumante|champanhe|aguardente|livros?|papelaria)\b|\b(?:camaras?(?! (?:web|usb)\b)|videovigilancia|dashcam|hikvision|jeweller|antivirus|norton|kaspersky|mcafee|draftsight|sistema operativo|reprodutor(?:es)? multimedia|laser tv|controlador(?:es)? (?:dj|de streaming)|extens(?:ao|oes) eletricas?|etui|fundas?|patrulha pata|playmobil|bases? monitor|baby monitor|clamp|estabilizador(?:es)?|telefone de conferencia|chaveador|monitor(?:es)? (?:de |para )?(?:temperatura|humidade|entrada|bebes?|glicose|glicemia|tensao|pressao|atividade|frequencia|sono|qualidade|consumo|cardiaco)|telecomandos?|moveis? (?:de |para )?tv|movel (?:de |para )?tv|mesas? consola|consolas? (?:de )?ar condicionado|webcam covers?|(?:maquinas?|bicicletas?) (?:de )?(?:remos?|spinning|estatica)|passadeiras?|treadmill|aristeia|conjunto de teclas|elago|extremebox|iptv|ecras? de projec\w+|board de carga|bases? (?:deslizantes?|anti)|interruptor(?:es)?|power supply|monitor stand|distribuidor(?:es)?|modulo de extensao|power strip|apresentador(?:es)?|painel de patch|dvds?|descodificador(?:es)?|sleeves?|tablets? de (?:desenho|escrita)|vodafone ready|sim ?racing|simucube|simagic|moza)\b|^(?:microsoft )?(?:windows|office|365)\b|\bswitch(?:es)? (?:[\w-]+ ){0,3}\d+[- ]?port|\btl-s[gfxl]\w*|\bcamaras?(?= usb).*\bip\b/],
 ['desktops',/^di [–-] /,'Torre'],
 ['componentes',/^(?:kit )?\d+ ?gb\b.{0,60}\bddr[2-5]\b|\bddr[2-5]\b(?=.*\b(?:u?dimm|cl ?\d\d|modulo|rgb|heatsink)\b)(?!.*\b(?:ssd|motherboard|am[45]|lga)\b)/,'Memória RAM'],
 ['componentes',/\bpsu\b|^(?!.*\b(?:carregador|cabo|ups|desktop|computador)\b).*\b\d{3,4} ?w\b(?=.*\b80 ?(?:\+|plus|p\b))/,'Fonte de alimentação'],
 ['componentes',/^(?:mb )?(?:asus|msi|gigabyte|asrock|biostar)\b.*\b(?:[abhxz]\d{3}\w*)\b(?=.*\b(?:am[45]|lga ?\d+|(?:micro |mini-?|e-?)?atx|ddr[45])\b)(?!.*\bssd\b)/,'Motherboard'],
 ['componentes',/^(?:amd|intel)\b(?=.*\b(?:lga ?\d*|fc-?lga\w*|am[45]|sp[356]|skt ?\d+|tray|nucleos|cache|\d+-core)\b)(?!.*\b(?:ssd|\d+ ?gb ddr\d)\b)/,'Processador'],
 ['componentes',/\b(?:rtx|gtx|rx|geforce) ?\d{4}\b(?=.*\bgddr\d)(?!.*\b(?:ssd|w11|windows)\b)/,'Placa gráfica'],
 ['componentes',/\bprocessador arrefecimento\b/,'Refrigeração'],
 ['componentes',/^teclados?\b.{0,30}\bpara (?:hp|asus|acer|lenovo|toshiba|dell|sony|samsung|msi)\b|\bedp\b|\b[34]0 ?pins?\b/,'Peça de portátil'],
 ['lego',/\blego\b(?!.*\b(?:ps[345]|xbox|nintendo switch|switch|wii|3ds|videojogo|lanterna|porta-?chaves|mochila|garrafa|lancheira|marmita|estojo|relogio|despertador|livro|caneta|canetas|capa|caixa de arrumacao)\b)/],
 ['instrumentos',/\b(?:teclados?|orgaos?|pianos?|sintetizador(?:es)?)\b(?=.*\b(?:musical|musicais|digital|casio|yamaha|roland|korg|\d\d teclas)\b)(?!.*\b(?:brinquedo|infantil|bebe|meses|gaming|mecanico|pc)\b)/,'Piano e teclado'],
 ['instrumentos',/^(?:guitarras? (?:classica|acustica|eletrica|portuguesa)|baixo eletrico|ukuleles?|cavaquinho|bateria (?:acustica|eletronica|digital)|cajon|violino|saxofone|clarinete|trompete|acordeao)\b(?!.*\b(?:brinquedo|infantil|bebe|lego)\b)/],
 ['vinis',/^(?:(?:disco (?:de |em )?)?vinil|vinyl|lp)\b(?!.*\b(?:autocolante|adesivo|portatil|tablet|telemovel|parede|tapete|limpeza|escova|capa)\b)/],
 ['cds',/^cds?\b(?! ?-?rw?\b)(?!.*\b(?:virge(?:m|ns)|gravave(?:l|is)|verbatim|leitor|jogo|ps\d|xbox)\b)/],
 ['perifericos',/\bmouse ?pads?\b|\btapetes?\b(?=.*\b(?:ratos?|mouse|gaming)\b)/,'Tapete de rato'],
 ['perifericos',/\bteclados?\b(?!.{0,50}\bpara (?:o )?(?:portat|macbook|laptop|ipad|tablet|galaxy tab))(?!.*\b(?:brinquedo|infantil|bebe|fechadura|alarme|musical)\b)/,'Teclado'],
 ['perifericos',/\b(?:ratos?|mouse|trackballs?|trackpad)\b(?!.*\b(?:peluche|brinquedo|gato|ratoeira|bebe|disfarce|ps[45]|nintendo|xbox|for hire)\b)/,'Rato'],
 [null,/\b(?:pop figures?|mickey|minnie|alcas?|capas?|bolsas?|malas?|mochilas?|estojos?|carteiras?|peliculas?|protec?tor(?:es)?|suportes?|stand|bracos?|bracadeiras?|jogos?|videojogos?|lego|funko|figuras?|canecas?|cadeiras?|cockpit|volantes?|comandos?|controle|gamepads?|joysticks?|pedais|ratos?|teclados?|tapetes?|canetas?|stylus|pencil|impressoras?|tinteiros?|toners?|projec?tor(?:es)?|radios?|relogios?|despertador(?:es)?|smartwatch(?:es)?|smartband|braceletes?|pulseiras?|correias?|cordao|lanyard|luvas|localizador(?:es)?|routers?|repetidor|powerlines?|access point|cameras? de vigilancia|ups|sai|reguas?|pilhas?|antenas?|pacotes? tv|tv ?(?:box|stick)|box|apple tv|chromecast|e-?readers?|leitor(?:es)?|cartao|cartoes|micro ?sd\w*|secure digital|pens?(?: drives?| usb)|servidor(?:es)?|nas\b|terminal|tpv|garantia|applecare|care pack|licenca|telefones? (?:fixo|sem fios?)|walkie-talkies?|bateria|substituicao|kit (?:de )?(?:limpeza|ferramentas)|spray|limpeza|agulhas?|cabeca|tampas?|bundle gaming|sinaletica|sinalizacao|quadros? interativos?|oculos|transmissor(?:es)?|caixas? (?:externas?|de carregamento|para discos?)|amplificador(?:es)?|auto-?radio|bastidor(?:es)?|painel solar|let.?s sing|(?:portatil|portateis|notebooks?|laptops?|macbooks?|chromebooks?)|computador(?:es)? portat(?:il|eis))\b/],
 // consumíveis e peças de eletrodomésticos
 [null,/\b(?:filtros?|sacos?|cafe (?:em grao|moido|soluvel)|capsulas?|pastilhas?|descalcificador(?:es)?|desincrustante|tabuleiros?|grelhas?|molduras?|pes de|esfreg\w+|recargas?|acessorios?|(?:kits?|conjunto) (?:de )?(?:mopas?|instalacao|manutencao|uniao|encastre|juncao|sobreposicao|acessorios)|detergentes?|liquido|mopas?|estacao de auto\w*|tubos?|mangueiras?|condutas?|garrafas?|tabuas?|lava[- ]?lo[ui]cas?|base de montagem|cafeteiras? italianas?|jarros? (?:de |para )?(?:agua|leite|filtr\w+)|escovas? (?:para|lateral|laterais|principal|de substituicao)|ferros? de soldar|robots? (?:de piscina|corta)|cabecas?|laminas?|rolos?|prateleiras?|gavetas?|cestos?|tachos?|frigideiras?)\b/],
 ['grandes-eletrodomesticos',/\b(?:caves?|garrafeiras?|adegas?) (?:de |para )?vinhos?|\bgarrafeira\b/,'Cave de vinho'],
 ['grandes-eletrodomesticos',/\b(?:arcas?|congelador(?:es)?) (?:congelador\w* )?(?:horizonta|vertica|frigorific|de encastre|\w+)|^arca\b/,'Arca congeladora'],
 ['grandes-eletrodomesticos',/\bfrigorificos?\b|\b(?:mini ?bar|side by side)\b|^(?:combinado|americano)\b/,'Frigorífico'],
 ['grandes-eletrodomesticos',/\b(?:maq(?:uinas?|\.)? (?:de )?)?lavar (?:e |\/ ?)?secar\b|\bmaq(?:uinas?|\.)? (?:de )?lavar roupa (?:e|\/) secar/,'Lavar e secar roupa'],
 ['grandes-eletrodomesticos',/\b(?:maq(?:uinas?|\.)? (?:de )?)?lavar (?:a )?lo[ui]ca\b/,'Lavar loiça'],
 ['grandes-eletrodomesticos',/\b(?:maq(?:uinas?|\.)? (?:de )?)?lavar (?:a )?roupa\b/,'Lavar roupa'],
 ['grandes-eletrodomesticos',/\b(?:maq(?:uinas?|\.)? (?:de )?)?secar (?:a )?roupa\b|\bsecador(?:es)? de roupa/,'Secar roupa'],
 ['pequenos-eletrodomesticos',/\b(?:mini ?-?fornos?|fornos? (?:de bancada|portat\w+|de pizza))\b/,'Mini forno'],
 ['grandes-eletrodomesticos',/\bmicro-? ?ondas\b/,'Micro-ondas'],
 ['grandes-eletrodomesticos',/\bfornos?\b/,'Forno'],
 ['grandes-eletrodomesticos',/\bfog(?:ao|oes|areiros?)\b/,'Fogão'],
 ['grandes-eletrodomesticos',/\bplacas? (?:\w+ )?(?:de |a )?(?:inducao|gas|vitro\w*|eletricas?|portat\w+|encastre|encastrar|cozinha|cozinhar|mistas?|domino)\b/,'Placa'],
 ['grandes-eletrodomesticos',/\bexaustor(?:es)?\b|^chamine\b/,'Exaustor'],
 ['grandes-eletrodomesticos',/\b(?:termoacumulador(?:es)?|esquentador(?:es)?|caldeiras? (?:mural|de condensacao|a gas)|bombas? de calor)\b/,'Água quente'],
 ['pequenos-eletrodomesticos',/\b(?:maq(?:uinas?|\.)? (?:de )?cafe|cafeteiras?|maquinas? (?:de )?(?:expresso|espresso|capsulas)|nespresso|dolce gusto)\b/,'Máquina de café'],
 ['pequenos-eletrodomesticos',/\bmoinhos? (?:de |eletrico )?(?:cafe|eletrico)/,'Moinho de café'],
 ['pequenos-eletrodomesticos',/\b(?:aspirador(?:es|a)? (?:\w+ )?rob(?:o|ot)|rob(?:o|ot)s? (?:de )?(?:aspira\w*|limpeza|limpa|com mopa|conga|vacuum)|robot vacuum|conga \w?\d+)\b/,'Aspirador robot'],
 ['pequenos-eletrodomesticos',/\b(?:mini )?aspirador(?:es)?\b|\bvacuum(?: cleaner)?\b|\bwet ?(?:&|and)? ?dry\b|\blava e aspira\b|\bconga\b/,'Aspirador'],
 ['pequenos-eletrodomesticos',/\b(?:maquinas? de limpeza|limpador(?:es|a)?|limpa(?:dor)? vidros|vassouras?) (?:a |eletric\w |de )?(?:vapor|estofos|eletric[ao]|vidros)|\bmaquinas? de limpeza\b/,'Limpeza a vapor'],
 ['pequenos-eletrodomesticos',/\bferros?\b(?= (?:de |a |com |c\/|eng|vap|vert|cald|\w+ ))|\b(?:centros?|sistemas?) de engomar|\bvaporizador(?:es)? (?:de roupa|vertica\w+|portat\w+)|\bescovas? a vapor/,'Ferro'],
 ['pequenos-eletrodomesticos',/\b(?:fritadeiras?|air ?fryers?|cecofry)\b/,'Fritadeira'],
 ['pequenos-eletrodomesticos',/\b(?:rob(?:o|ot)s? (?:de )?cozinha|bimby|processador(?:es)? (?:de )?alimentos)\b/,'Robot de cozinha'],
 ['pequenos-eletrodomesticos',/\bbatedeiras?\b/,'Batedeira'],
 ['pequenos-eletrodomesticos',/\bvarinhas?\b/,'Varinha mágica'],
 ['pequenos-eletrodomesticos',/\b(?:liquidificador(?:es|as?)?|picadoras?|trituradoras?|blenders?)\b/,'Liquidificador e picadora'],
 ['pequenos-eletrodomesticos',/\b(?:espremedor(?:es)?|centrifugadoras?|extrator(?:es)? de sumos?)\b/,'Espremedor'],
 ['pequenos-eletrodomesticos',/\b(?:torradeiras?|sandw?icheiras?|sanduicheiras?|tostadeiras?|tostadora)\b/,'Torradeira e sanduicheira'],
 ['pequenos-eletrodomesticos',/\b(?:chaleiras?|jarros? eletricos?|fervedor(?:es)?|dispensador(?:es)? de agua)\b/,'Chaleira'],
 ['pequenos-eletrodomesticos',/\b(?:grelhador(?:es)?|barbecues?|raclettes?|chapas? de grelhar)\b/,'Grelhador'],
 ['pequenos-eletrodomesticos',/\b(?:arrozeiras?|panelas? (?:de )?(?:\w+ )?eletricas?|slow cookers?|cozedura lenta|cozedor(?:es)?(?!.*micro)|panela a vapor|sodastream|(?:batedor(?:es)?|emulsionador(?:es)?|espumador(?:es)?) (?:de leite|smeg)|iogurteiras?|crepeiras?|fiambreiras?|maquinas? (?:de )?(?:fazer )?(?:pao|sopas?|granizados|preparacao (?:de )?bebidas|gelados?|gelo|selar|vacuo|waffles?|pipocas|massa|embalar|cozinhar))\b/,'Outros de cozinha'],
 ['pequenos-eletrodomesticos',/\bbalancas?\b|\bbody composition scale|\bsmart scale/,'Balança'],
 ['pequenos-eletrodomesticos',/\b(?:ar(?:es)? condicionados?|climatizador(?:es)?)\b/,'Ar condicionado'],
 ['pequenos-eletrodomesticos',/\bdesumidificador(?:es)?\b/,'Desumidificador'],
 ['pequenos-eletrodomesticos',/\b(?:purificador(?:es)? (?:de )?ar|humidificador(?:es)?)\b/,'Purificador e humidificador'],
 ['pequenos-eletrodomesticos',/\b(?:termoventilador(?:es)?|aquecedor(?:es)?|convec?tor(?:es)?|radiador(?:es)? (?:a |de )?(?:oleo|eletric\w+)|emissor(?:es)? termicos?|colunas? de ar|lareiras? eletricas?)\b/,'Aquecimento'],
 ['pequenos-eletrodomesticos',/\bventoinhas? (?:\w+ )?(?:de |usb |mural)?(?:mesa|pe|torre|teto|parede|mural|coluna|chao|portatil)\b|\bventoinhas? (?=.*(?:tristar|orbegozo|cecotec|taurus|ufesa|jata|rowenta|flama|honeywell|meaco|dyson|shark|xiaomi|kunft|becken|artica|velocidades))|\bventilador(?:es)? (?:de )?(?:mesa|pe|torre|teto|coluna|chao)\b/,'Ventoinha'],
 ['pequenos-eletrodomesticos',/\b(?:maquinas? (?:de )?(?:barbear|cortar cabelo|depilar|aparar|corte)|aparador(?:es|as?)?(?! de (?:relva|sebes))|depiladoras?|barbeador(?:es)?|epilador)\b/,'Barbear e depilar'],
 ['pequenos-eletrodomesticos',/\b(?:secador(?:es)?|alisador(?:es)?|modelador(?:es)?|escovas? (?:secadoras?|modeladoras?|alisadoras?|de ar quente|rotativas?)|pranchas? (?:de )?(?:cabelo|alisa\w+))\b/,'Cabelo'],
 ['pequenos-eletrodomesticos',/\bescovas? (?:de dentes )?eletricas?|\bescovas? de dentes\b(?=.*(?:eletric|recarreg|sonic|oral-?b|philips|\bio ?\d))|\birrigador(?:es)?\b/,'Higiene oral'],
 ['consolas',/\bconsolas?\b(?!.*\b(?:gavetas?|carvalho|madeira|entrada|prateleiras?|movel|espelho|marmore)\b)|^(?:sony |microsoft )?(?:playstation [45]|ps5|nintendo switch|xbox series)\b|^(?:asus |lenovo |valve )?(?:(?:rog|xbox) ally|steam deck|legion go|msi claw)\b/],
 ['carregadores',/\bfonte de alimentacao (?:de )?\d+ ?w para\b/,'Para portátil'],
 ['componentes',/\bbateria\b.{0,60}\b(?:port[aá]t|macbook|thinkpad|latitude|laptop)|\b(?:ecra|lcd|teclado|ventoinha|display) (?:lcd )?(?:de substituicao )?(?:para|p\/) (?:o )?(?:portat|macbook|laptop)/,'Peça de portátil'],
 ['componentes',/\bbases? (?:de )?(?:refrigeracao|ventilacao|ventilada)/,'Refrigeração'],
 ['componentes',/\b(?:water ?cool\w*|coolers?|dissipador(?:es)?|ventoinhas?|(?:pastas?|massa|almofadas?|adesivo) termic[ao]s?|arrefecimento liquido|refrigeracao liquida|thermal grizzly|metal liquido)\b/,'Refrigeração'],
 ['componentes',/\bmother ?boards?\b|\bplacas?[- ]mae\b/,'Motherboard'],
 ['componentes',/\bplacas? graficas?\b|^(?:asus|msi|gigabyte|zotac|pny|palit|gainward|sapphire|asrock|inno3d)?\s*(?:geforce|radeon rx)/,'Placa gráfica'],
 ['componentes',/\bprocessador(?:es)?\b|^cpu\b/,'Processador'],
 ['componentes',/\bmemorias? (?:ram|ddr\d|dimm|so-?dimm)|\bso-?dimm\b|^(?:kingston |corsair |g\.?skill |crucial ).{0,30}\bddr[345]/,'Memória RAM'],
 ['componentes',/\b(?:fontes? (?:de )?alimentacao|fonte (?:atx|sfx|modular)|fonte\b)/,'Fonte de alimentação'],
 ['componentes',/\bcaixas? (?:de |para )?(?:pc|computador)|\bcaixas? (?:\w+ )?(?:e-?atx|(?:micro|mini|m)[- ]?(?:atx|itx)|atx|itx|mid|full|torre|gaming)|\btorre (?:atx|gaming)|^caixas? (?=.*(?:\batx\b|\bitx\b|vidro temperado|tempered glass))/,'Caixa'],
 ['componentes',/\bplacas? de (?:som|rede|captura|expansao)|\bplaca pcie?/,'Placa de expansão'],
 ['componentes',/\bdiscos? (?:rigidos? )?(?:ssd )?internos?|\bssd (?:interno|m\.?2|nvme|sata)/,'Disco interno'],
 ['discos',/\bdiscos? (?:rigidos? |duros? )?(?:portat(?:il|eis) )?(?:mini )?(?:ssd )?(?:portat(?:il|eis) |mini )?extern[oa]s?|\bdiscos? (?:mini )?ssds? extern|\bssds? (?:portat(?:il|eis) )?extern[oa]s?|\bssd portatil|\bdisco (?:ssd )?portatil/],
 ['componentes',/\bdiscos? (?:rigidos?|duros?|ssd|m\.?2|nvme|sata)\b|\bssds?\b/,'Disco interno'],
 ['docks',/\b(?:docking(?: stations?)?|docks?|bases? de ligacao|estac(?:ao|oes) de (?:ancoragem|acoplamento))\b/,'Dock'],
 ['docks',/\b(?:adaptador (?:usb-c )?|mini )?hubs?\b/,'Hub'],
 ['carregadores',/\b(?:power ?banks?|bateria externa)\b/,'Powerbank'],
 ['carregadores',/\b(?:carregador(?:es)?|bases? de (?:carregamento|carga)|adaptador(?:es)? (?:de )?(?:corrente|alimentacao)|transformador)\b/],
 ['cabos',/\badaptador(?:es)?\b|\bconversor(?:es)?\b|\breceptor bluetooth|\b(?:splitter|repartidor|switch hdmi|comutador hdmi|caixa de distribuicao)\b/,'Adaptador'],
 ['cabos',/\bcabos?\b/,'Cabo'],
 ['webcams',/\bweb ?cams?\b|\bcamaras? web\b/],
 ['gira-discos',/\bgira[- ]?discos\b/],
 ['fones',/\bheadsets?\b|\bausc\w+ (?:\w+ )?gaming/,'Headset'],
 ['fones',/\b(?:auricular(?:es)?|auriculuar|earphones?|earbuds?|earpods|airpods(?! max)|(?:galaxy|redmi|pixel) buds|true wireless|in[- ]?ear monitors?|monitor(?:es)?(?=\b.*\bin[- ]?ear))\b/,'In-ear'],
 ['fones',/\b(?:auscultador(?:es)?|headphones?|airpods max)\b/,'Auscultadores'],
 ['microfones',/\b(?:micro(?:fone|phone)s?|sistema de microfone)\b/],
 ['colunas',/\bsound ?bars?\b|\bbarras? de som\b/,'Soundbar'],
 ['colunas',/\b(?:partybox|boombox)\b/,'Coluna de festa'],
 ['colunas',/\b(?:colunas?|altifalantes?|subwoofers?)\b/,'Coluna'],
 ['tablets',/\b(?:tablets?|ipads?|galaxy tab|redmi pad|xiaomi pad)\b/],
 ['desktops',/\b(?:all[- ]in[- ]one|aio|imacs?)\b(?<!^(?:.*\b(?:kraken|acoustic|alphatheta|triangle)\b.*))(?!.*\b(?:colunas?|liquid\w*|refrigeracion|cooler|arctic|kraken|streamer|amplificador|acoustic|impressora)\b)/,'All-in-one'],
 ['desktops',/\b(?:mac (?:mini|studio|pro))\b/,'Mac'],
 ['desktops',/\b(?:mini[- ]?pcs?|barebones?(?=.*\b(?:intel|amd|ryzen|core|celeron)\b)|nuc)\b/,'Mini PC'],
 ['desktops',/\b(?:desktops?|computador(?:es)?|pc gaming|ideacentre|thinkcentre|optiplex|elitedesk|prodesk|thinkstation|omen \d\dl|victus \d\dl)\b|^pc\b/,'Torre'],
 ['monitores',/\bmonitor(?:es)?\b(?!.*(?<!\b(?:com|e|c\/) )\bcolunas?\b(?! (?:integrad|incorporad|embutid)))/],
 ['televisoes',/\b(?:televis(?:ao|oes|or|ores)|(?:smart |google |android |led |oled |qled )?tvs?)\b/],
 ['telemoveis',/\b(?:smartphones?|iphones?|galaxy (?:[asmz]\d|z )|redmi (?:note|a?\d)|motorola (?:edge|razr|moto)|moto [ge]\d|google pixel|oppo (?:find|reno|a\d)|poco [cfmx]\d)/,'Smartphone'],
 ['telemoveis',/\btelemove(?:l|is)\b|\btelefones? move(?:l|is)\b/,'Telemóvel'],
]
function classify(raw){
 let t=fold(raw).split(' + ')[0],best=null // ofertas em pack ("+ carregador") não contam
 for(const [cat,re,type] of NOUNS){const i=t.search(re);if(i>=0&&(!best||i<best.i))best={i,cat,type}}
 if(!best)return undefined // nada reconhecido: quem chama pode tentar outra pista
 let {cat,type}=best
 if(!cat){
  // peças de portátil começam por palavras excluídas (bateria, teclado, ecrã)
  if(/^(?:bateria|teclado|ecra|display|ventoinha)\b.{0,60}\bpara (?:portat|macbook|laptop)/.test(t))return {cat:'componentes',type:'Peça de portátil'}
  return null
 }
 // "Peça X para frigorífico" não é um frigorífico; móveis e ferramentas de jardim também não
 if(cat.endsWith('eletrodomesticos')&&(/\b(?:para|p\/|compativel com)(?: \w+){0,4} ?$/.test(t.slice(0,best.i))||/\bgardena\b|\bmakita\b|\brelva\b/.test(t)))return null
 // acessórios que mencionam o produto principal antes do substantivo certo
 if(['telemoveis','tablets','monitores','televisoes','consolas','fones','colunas'].includes(cat)&&/\b(?:capa|pelicula|protec?tor|suporte de|suporte para|correia|vidro temperado|kit de limpeza|estojo para|screen protect\w*)\b/.test(t.slice(best.i,best.i+45))&&!/\bcom (?:capa|suporte|estojo)|\+ ?capa|^tablet (?!para)/.test(t))return null
 if(['telemoveis','tablets','monitores','televisoes','consolas','desktops','gira-discos'].includes(cat)&&/\b(?:para|p\/|for|compativel com|suporta)(?: (?:o|a|os|as|seu|\w+)){0,2} ?$/.test(t.slice(0,best.i)))return null
 // portátil sem a palavra "portátil": só o SSD da ficha técnica foi reconhecido
 if(['componentes','desktops'].includes(cat)&&type!=='Peça de portátil'&&/\b(?:surface (?:book|laptop|pro)|omnibook|thinkpad|ideapad|vivobook|zenbook|elitebook|probook|macbook|latitude|galaxy book|chromebook)\b/.test(t.slice(0,best.i))&&!/\b(?:para|p\/|compativel)\b/.test(t))return null
 // peças e capas que só dizem o modelo ("Lcd iPhone 13", "OtterBox Symmetry iPhone 16")
 if(['telemoveis','tablets'].includes(cat)&&(/^(?:lcd|flex|chassi|touch|tampa|vidro|ecra|display|modulo|placa|conector|camara|kit|oferta|bundle(?! (?:smartphone|tablet|samsung)))\b/.test(t)||/\b(?:otterbox|spigen|silicone|symmetry|defender|service pack|folio|case|cover|bumper|funda|pencil|crossbody)\b/.test(t)&&!/\bcom (?:capa|folio|pencil|caneta)|\+ ?(?:capa|folio|pencil|caneta)|^(?:bundle )?tablet (?!para)/.test(t)))return null
 if(cat==='consolas'&&!type)type=/\bally\b|legion go|steam deck|msi claw|ryzen|razer edge/.test(t)?'PC portátil':/playstation|ps[345]\b/.test(t)?'PlayStation':/xbox/.test(t)?'Xbox':/switch|nintendo|[23]ds\b/.test(t)?'Nintendo':'Retro e outras'
 if(cat==='desktops'&&type!=='All-in-one'&&/\b(?:all[- ]in[- ]one|aio)\b/.test(t))type='All-in-one'
 if(cat==='desktops'&&type==='Torre'&&/\bmini\b/.test(t))type='Mini PC'
 if(cat==='perifericos'&&/\b(?:apoio|descanso|para|p\/) ?(?:o |de )?$/.test(t.slice(0,best.i)))return null
 if(cat==='instrumentos'&&/\bpara ?$/.test(t.slice(0,best.i)))return null
 if(cat==='perifericos'&&type!=='Tapete de rato'&&/\bteclado\b.*\b(?:rato|mouse)\b/.test(fold(raw)))type='Teclado e rato'
 if(cat==='televisoes'&&/\b(?:tv (?:\w+ )?(?:box|stick)|minitorre|caja)\b/.test(t))return null
 if(cat==='desktops'&&/\b(?:power supply|adesiv[ao]s?|para imac)\b/.test(t))return null
 if(cat==='discos'&&/^caixas?\b(?! e disco)/.test(t))return null
 if(type==='Disco interno'&&/\bram\b/.test(t))return undefined // "16GB RAM + 1TB SSD" é um computador
 if(cat==='microfones'&&/\bmicrofones? (?:p\/ )?(?:iphone|blackview|samsung|xiaomi|huawei|oppo)\b/.test(t))return null
 if(cat==='lego'){if(/\b(?:livros?|papelaria|lapis|peluches?|canetas?|cartao de atividades|mochila|lancheira|porta-?chaves)\b/.test(t))return null;type=legoTheme(t)}
 if(cat==='discos')type=/\bssd\b/.test(t)?'SSD externo':'Disco rígido externo'
 if(cat==='fones'&&type!=='Headset'&&/\bgaming\b/.test(t))type='Headset'
 if(cat==='carregadores'&&!type)type=/sem fios?|wireless|magsafe|\bqi\d?\b|magnetico/.test(t)?'Sem fios':/isqueiro|carro|automovel|viatura/.test(t)?'Automóvel':/portat|laptop|macbook|notebook/.test(t)?'Para portátil':'Parede e secretária'
 if(cat!=='lego'&&/\b(?:brinquedos?|de brincar|building blocks?|fisher-?price|meu primeiro|barbie|luz e som|my home|leap ?frog|chupa-chupa|infantil bontempi)\b/.test(t)&&cat!=='fones')return null
 return {cat,type}
}
const THEMES=['Star Wars','Technic','City','Friends','Ninjago','Harry Potter','Marvel','Disney','Creator','Icons','Botanical','Duplo','Speed Champions','Minecraft','Super Mario','Architecture','Ideas','Art','Classic','Jurassic World','Sonic','Animal Crossing','Fortnite','DreamZzz','Batman','Minifigures','Editions','Pokémon','Wednesday','Gabby']
const legoTheme=t=>THEMES.find(x=>new RegExp('\\b'+fold(x)+'\\b').test(t))||(/\bbotanic/.test(t)?'Botanical':/spider-?man|avengers|vingadores|homem[- ]aranha/.test(t)?'Marvel':/jurassic/.test(t)?'Jurassic World':/princesa|frozen|stitch/.test(t)?'Disney':'Outros temas')
// abaixo disto é acessório, peça ou brinquedo com o nome do produto
const FLOOR={telemoveis:15,tablets:40,televisoes:60,desktops:80,monitores:35,consolas:15,colunas:6,fones:4,'gira-discos':30,discos:20,'pequenos-eletrodomesticos':6,'grandes-eletrodomesticos':15},TYPE_FLOOR={Smartphone:40,'Piano digital':60,Guitarra:35} // pautas de música também dizem "piano"
const plausible=(c,price)=>price>=(TYPE_FLOOR[c.type]||FLOOR[c.cat]||0)
const refurb=t=>/recondicionado|refurbished|outlet|caixa aberta|grade [abc]\b|usad[oa]\b|semi-?novo/i.test(t)?'Recondicionado':'Por confirmar'

function writeJson(file,data){fs.writeFileSync(file+'.tmp',JSON.stringify(data));fs.renameSync(file+'.tmp',file)}
// lojas de brinquedos: o "frigorífico" delas é de brincar, só o LEGO interessa
const TOYS=/^(?:toyplanet\.pt|versusgamecenter\.pt|www\.(?:brinquedosonline\.pt|centroxogo\.pt|drim\.pt|juguetilandia\.com|papagaiosempenas\.pt))$/
const JUNK=/^(?:p[áa]gina inicial|in[íi]cio|home|jugueter[íi]a online)$|\b(?:\d+ ?(?:g|ml|cl)|0[.,]\d+ ?l)$/i // página que não é de produto, ou mercearia
const SHEET=/\b(?:partition|songbook|studies|exercices|concerto|sonat[ae]|chant|volume \d)\b/i
const keep=(source,cat,x)=>!(cat==='instrumentos'&&SHEET.test(x.title))&&(!TOYS.test(source)||cat==='lego')&&!(JUNK.test(x.title)&&cat!=='componentes'&&!['vinis','cds'].includes(cat))&&plausible({cat,type:x.type},x.price)
function writeCats(source,rows){
 fs.mkdirSync(DIR,{recursive:true})
 const by=Object.fromEntries(IDS.map(id=>[id,[]]))
 for(const {cat,...x} of rows)if(keep(source,cat,x))by[cat]?.push(x)
 for(const id of IDS){const f=DIR+'/'+id+'.'+source+'.json';if(by[id].length||fs.existsSync(f))writeJson(f,by[id])} // sem criar dezenas de ficheiros vazios por loja
 // contagem por subcategoria, para o menu não ter de abrir todas as categorias
 const subs={}
 for(const id of IDS)for(const x of by[id])for(const v of x.genre?.length?x.genre:[x.type])if(v)(subs[id]??={})[v]=(subs[id][v]||0)+1
 writeJson(DIR+'/_subs.'+source+'.json',subs)
 return Object.entries(by).filter(([,v])=>v.length).map(([k,v])=>k+' '+v.length).join(', ')
}
function readCats(source){
 return IDS.flatMap(cat=>{try{return JSON.parse(fs.readFileSync(DIR+'/'+cat+'.'+source+'.json','utf8')).map(x=>({...x,cat}))}catch{return []}})
}

// Darty: API JSON pública do Shopify, com disponibilidade real. 1 pedido por segundo; o limite da loja anda pelos 70 seguidos.
async function darty(){
 const cols='smartphones-e-telemoveis tablets-e-readers tvs desktops monitores auscultadores-e-auriculares headsets colunas-de-som soundbars gira-discos consolas armazenamento webcams microfones componentes-acessorios-pc cabos-adaptadores cabos-hdmi carregadores-e-cabos-telemovel cabos-tv grandes-eletrodomesticos pequenos-eletrodomesticos climatizacao-aquecimento aquecimento-agua aspiracao-limpeza aparadores-e-depiladoras maquinas-de-barbear cuidados-cabelo higiene-oral'.split(' ')
 // cada ciclo começa noutra coleção: se a loja cortar a meio, as últimas também chegam a ser lidas
 cols.push(...cols.splice(0,Math.floor(Date.now()/1800000)%cols.length))
 const map=new Map(readCats('darty').filter(x=>Date.now()-x.checked<86400000).map(x=>[x.url,x]))
 let fresh=0
 outer:for(const col of cols)for(let page=1;page<=40;page++){
  const url=`https://darty.pt/collections/${col}/products.json?limit=250&page=${page}`
  let r=await fetch(url,{headers:{'User-Agent':UA},signal:AbortSignal.timeout(20000)})
  if(r.status===429){await sleep(1000*Math.min(120,+r.headers.get('retry-after')||60));r=await fetch(url,{headers:{'User-Agent':UA},signal:AbortSignal.timeout(20000)})}
  if(r.status===429||r.status===403){console.log('Darty: limite de pedidos em '+col+', continua no próximo ciclo.');break outer}
  if(!r.ok)break
  const {products}=await r.json()
  for(const p of products||[]){
   const title=String(p.title||'').replace(/\s+/g,' ').trim()
   let c=classify(title);if(c===undefined)c=classify(p.product_type)
   const v=p.variants?.find(x=>x.available&&+x.price>0)||p.variants?.[0],price=+v?.price
   if(!c||!(price>0))continue
   const photos=(p.images||[]).map(i=>i.src).filter(Boolean).slice(0,5),url='https://darty.pt/products/'+p.handle
   map.set(url,{cat:c.cat,type:c.type,shop:'DARTY',title,price,brand:p.vendor,url,img:photos[0]||'',photos,
    desc:String(p.body_html||'').replace(/<[^>]+>/g,' ').replace(/&[a-z#0-9]+;/gi,' ').replace(/\s+/g,' ').trim().slice(0,280),
    ean:String(v.barcode||p.handle.match(/(\d{13})$/)?.[1]||'').replace(/\D/g,'')||undefined,
    stock:v.available?'Em stock':'Sem stock',condition:refurb(title),checked:Date.now(),
    evidence:'API pública da loja (Shopify) · '+(v.available?'disponível para compra':'sem stock')})
   fresh++
  }
  await sleep(1000)
  if((products||[]).length<250)break
 }
 if(!fresh)throw Error('Darty: nada recolhido, mantém dados anteriores')
 console.log('Darty:',writeCats('darty',[...map.values()]))
}

// Poupando.pt aceita cerca de 60 pedidos por minuto. Cada execução gasta no máximo 10 minutos a 40 por minuto,
// alternando listagem (preço mínimo e lojas) com fichas (preço por loja), e retoma onde ficou.
const PP=[['tecnologia/smartphones',90],['tecnologia/tablets',40],['tecnologia/televisores',70],['tecnologia/monitores',110],['tecnologia/computadores',40],['tecnologia/audio',210],['tecnologia/gaming',150],['tecnologia/componentes',420],['tecnologia/perifericos',510],['tecnologia/acessorios-telemovel',400],
 ['bebe-brinquedos/brinquedos?marca=Lego',34],
 ['eletrodomesticos/frio',94],['eletrodomesticos/lavagem',77],['eletrodomesticos/fogoes-fornos',131],['eletrodomesticos/cafe',36],['eletrodomesticos/cozinha',252],['eletrodomesticos/limpeza',55],['eletrodomesticos/engomar',8],['eletrodomesticos/climatizacao',107]]
const PP_SHOPS={worten:'Worten',pcdiga:'PCDIGA',radiopopular:'Rádio Popular',globaldata:'Globaldata',novoatalho:'NovoAtalho',euronics:'Euronics',chip7:'CHIP7',chipman:'Chipman',clickfiel:'Clickfiel',auchan:'Auchan'}
const DAY=86400000
function poupandoRows(products){
 const out=[]
 for(const p of products){
  const c=classify(p.nome)
  if(!c)continue
  const base={...c,brand:p.marca,ean:p.gtin,img:p.imagem||'',photos:p.imagem?[p.imagem]:[],stock:'Por confirmar',source:'Poupando',desc:'Preço listado via Poupando.pt. Confirma disponibilidade e variante na loja.',evidence:'Preço listado via Poupando.pt · confirmar stock na loja'}
  if(p.ofertas?.length){for(const o of p.ofertas)out.push({...base,shop:o.shop,title:o.title||p.nome,price:o.price,url:o.url,condition:refurb(o.title||p.nome),observed:o.observed,checked:p.detailAt});continue}
  const single=p.lojas.length===1
  if(single&&p.lojas[0]==='darty')continue
  out.push({...base,shop:single?PP_SHOPS[p.lojas[0]]||p.lojas[0]:null,offers:single?undefined:p.lojas.length,title:p.nome,price:p.precoMin,url:'https://poupando.pt/p/'+encodeURIComponent(p.id)+'/'+encodeURIComponent(p.slug),condition:refurb(p.nome),observed:p.atualizado,checked:p.seen})
 }
 return out
}
// link da oferta disponível mais barata numa ficha do Poupando
function poupandoShop(html){
 const p=JSON.parse(html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1]||'{}').props?.pageProps?.p
 return (p?.ofertas||[]).filter(o=>o.disponivel!==false&&+o.preco>0&&/^https:\/\//.test(o.url||'')).sort((a,b)=>a.preco-b.preco)[0]?.url.split('?utm_')[0]
}
async function poupando(minutes=10){
 fs.mkdirSync(DIR,{recursive:true})
 const STATE='tmp/poupando-cat.json'
 let st={i:0,page:1,products:{}}
 try{st=JSON.parse(fs.readFileSync(STATE,'utf8'))}catch{}
 const home=await fetch('https://poupando.pt/c/tecnologia/portateis',{headers:{'User-Agent':UA},signal:AbortSignal.timeout(15000)})
 if(!home.ok)throw Error('Poupando HTTP '+home.status)
 const bid=JSON.parse((await home.text()).match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1]||'{}').buildId
 if(!bid)throw Error('Poupando: sem buildId')
 const end=Date.now()+minutes*60000
 let n=0,fails=0,blocked=0
 // devolve null em erro, undefined quando a loja pede para parar
 async function data(path){
  n++;await sleep(1500)
  try{
   const r=await fetch('https://poupando.pt/_next/data/'+bid+'/'+path,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(15000)})
   if(r.status===403)return undefined
   if(r.status===429){if(++blocked>2)return undefined;await sleep(1000*Math.min(120,+r.headers.get('retry-after')||60));return null}
   if(!r.ok)throw Error(r.status)
   fails=0;return await r.json()
  }catch{return ++fails>=5?undefined:null}
 }
 // fichas mais antigas primeiro; só faz sentido abrir quando há mais do que uma loja
 let todo=Object.values(st.products).filter(p=>p.lojas.length>1&&!(Date.now()-p.detailAt<DAY)&&classify(p.nome)).sort((a,b)=>(a.detailAt||0)-(b.detailAt||0)||b.lojas.length-a.lojas.length)
 for(let turn=0;Date.now()<end;turn++){
  if(turn%2&&todo.length){
   const p=todo.shift(),j=await data('p/'+encodeURIComponent(p.id)+'/'+encodeURIComponent(p.slug)+'.json')
   if(j===undefined)break
   const d=j?.pageProps?.p
   if(!d)continue
   p.ofertas=(d.ofertas||[]).filter(o=>o.disponivel!==false&&o.loja!=='darty'&&+o.preco>0&&/^https:\/\//.test(o.url||'')).map(o=>({shop:PP_SHOPS[o.loja]||o.lojaNome||o.loja,title:String(o.nome||'').replace(/\s+/g,' ').trim(),price:+o.preco,url:o.url.split('?utm_')[0],observed:String(o.atualizado||'').slice(0,10)}))
   p.detailAt=Date.now()
   continue
  }
  const [slug,max]=PP[st.i]
  const [path,query='']=slug.split('?'),j=await data('c/'+path+'.json?'+query+'&pagina='+st.page)
  if(j===undefined)break
  const r=j?.pageProps?.result
  for(const p of r?.produtos||[]){
   if(p.disponivel===false||!(p.precoMin>0)||!p.lojasLista?.length||!classify(p.nome))continue
   const old=st.products[p.id]
   const next=st.products[p.id]={id:p.id,slug:p.slug,nome:p.nome.replace(/\s+/g,' ').trim(),marca:p.marca,gtin:p.gtin?String(p.gtin).replace(/\D/g,''):undefined,imagem:p.imagem,precoMin:p.precoMin,lojas:p.lojasLista,atualizado:String(p.atualizado||'').slice(0,10),seen:Date.now(),ofertas:old?.ofertas,detailAt:old?.detailAt}
   if(!old&&next.lojas.length>1)todo.push(next)
  }
  if(j&&st.page<Math.min(max,Math.ceil((r?.total||0)/24)))st.page++
  else if(j||st.page>=max){st.i=(st.i+1)%PP.length;st.page=1}
  else st.page++
 }
 for(const p of Object.values(st.products)){
  if(p.detailAt&&Date.now()-p.detailAt>=2*DAY){delete p.ofertas;delete p.detailAt}
  if(Date.now()-p.seen>=2*DAY)delete st.products[p.id]
 }
 writeJson(STATE,st)
 console.log('Poupando ('+n+' pedidos):',writeCats('poupando',poupandoRows(Object.values(st.products))))
}

// Fnac: a loja recusa o browser do servidor, por isso o preço vem das fichas públicas da Forretas, com link direto para a Fnac.
// Alterna listagens com fichas, um pedido de cada vez, e retoma onde ficou. shortcut: 12 páginas por listagem, subir se faltarem produtos.
const FR=('informatica-e-gaming/ computadores mini-pc-e-barebone monitores tablets-e-acessorios armazenamento consolas playstation xbox nintendo cabos-e-adaptadores placas-graficas processadores motherboards fontes-de-alimentacao componentes webcams teclados ratos-e-tapetes|telemoveis/ iphone telemoveis-samsung telemoveis-xiaomi outros-telemoveis smartphones-recondicionados powerbank acessorios-para-telemoveis|imagem-e-som/ televisoes auscultadores colunas-de-som som gira-discos musica microfones guitarras pianos-e-teclados instrumentos-musicais acessorios-musica|brinquedos-e-puericultura/ lego|'
 +'eletrodomesticos/ aspiradores aspiradores-robot maquinas-de-cafe fritadeiras robots-de-cozinha varinhas-magicas torradeiras-e-tostadeiras chaleiras microondas ferros-de-engomar frigorificos-e-refrigeracao maquinas-de-lavar-roupa maquinas-de-lavar-loica maquinas-de-barbear-e-aparadores secadores-de-cabelo alisadores-e-modeladores-de-cabelo aquecedores ar-condicionado-e-climatizacao').split('|').flatMap(g=>{const [base,...subs]=g.split(' ');return subs.map(x=>base+x)})
// produtos de uma listagem cuja imagem vem da Fnac
const forretasList=html=>html.split('class="card product-card"').slice(1).filter(c=>/data-remote="[^"]*fnac-static/.test(c)).map(c=>c.match(/href="(\/p\/\d+\/[^"?]+)"/)?.[1]).filter(Boolean)
function forretasFnac(html){
 const $=require('cheerio').load(html),title=$('h1').first().text().replace(/\s+/g,' ').trim(),c=classify(title)
 if(!c)return null
 let ld={};try{ld=JSON.parse($('script[type="application/ld+json"]').first().text())}catch{}
 for(const a of $('a[onclick*="stampGoogleTags(\'FNAC\'"]').get()){
  const url=String($(a).attr('href')).trim().split(/[?#]/)[0],text=$(a).closest('.grid-x, .row').text().replace(/\s+/g,' ')
  const m=text.slice(text.lastIndexOf('FNAC')).match(/(\d{1,3}(?:[ .]\d{3})+|\d+)[.,](\d{2})\s*€/),price=m&&+(m[1].replace(/\D/g,'')+'.'+m[2])
  if(!/^https:\/\/www\.fnac\.pt\/./.test(url)||!price||!plausible(c,price))continue
  const img=/brevemente/i.test(ld.image||'')?'':ld.image||''
  return {...c,shop:'Fnac Portugal',title,price,brand:ld.brand?.name,ean:String(ld.gtin13||'').match(/^\d{12,13}$/)?.[0],url,img,photos:img?[img]:[],desc:'Preço listado via Forretas.com. Confirma disponibilidade e variante na loja.',stock:'Por confirmar',condition:refurb(title),source:'Forretas',observed:new Date().toISOString().slice(0,10),checked:Date.now(),evidence:'Preço listado via Forretas.com · confirmar stock na loja'}
 }
 return null
}
async function forretas(minutes=10){
 fs.mkdirSync('tmp',{recursive:true})
 const STATE='tmp/forretas-cat.json',end=Date.now()+minutes*60000
 let st={i:0,page:1,products:{}},n=0,fails=0
 try{st=JSON.parse(fs.readFileSync(STATE,'utf8'))}catch{}
 // null em erro, undefined quando a loja pede para parar
 async function page(path){
  n++;await sleep(1200)
  try{
   const r=await fetch('https://forretas.com'+path,{headers:{'User-Agent':UA,'Accept-Language':'pt-PT,pt;q=0.9'},signal:AbortSignal.timeout(20000)})
   if(r.status===403||r.status===429)return undefined
   if(!r.ok)throw Error(r.status)
   const t=await r.text();fails=0;return t
  }catch{return ++fails>=5?undefined:null}
 }
 const todo=Object.keys(st.products).filter(k=>!(Date.now()-st.products[k].at<DAY)).sort((a,b)=>(st.products[a].at||0)-(st.products[b].at||0))
 for(let turn=0;Date.now()<end;turn++){
  if(turn%4&&todo.length){
   const k=todo.shift(),t=await page(k)
   if(t===undefined)break
   if(t)Object.assign(st.products[k],{at:Date.now(),row:forretasFnac(t)})
   continue
  }
  const t=await page('/'+FR[st.i%FR.length]+'?pagina='+st.page)
  if(t===undefined)break
  for(const k of forretasList(t||'')){if(!st.products[k])todo.push(k);st.products[k]={...st.products[k],seen:Date.now()}}
  if(st.page<Math.min(12,Math.max(1,...[...(t||'').matchAll(/paginate_onClick\((\d+)\)/g)].map(m=>+m[1]))))st.page++
  else{st.i=(st.i+1)%FR.length;st.page=1}
 }
 for(const k in st.products)if(Date.now()-st.products[k].seen>=2*DAY)delete st.products[k]
 writeJson(STATE,st)
 const rows=[...new Map(Object.values(st.products).filter(p=>p.row).map(p=>[p.row.url,p.row])).values()]
 console.log('Forretas/Fnac ('+n+' pedidos, '+Object.keys(st.products).length+' fichas):',writeCats('forretas-fnac',rows))
}

module.exports={IDS,plausible,UA,fold,sleep,classify,writeCats,readCats,refurb,keep,poupandoRows,poupandoShop,forretasList,forretasFnac}
if(require.main===module){
 const job={darty,poupando,forretas}[process.argv[2]]
 if(!job){console.error('Uso: node categorias.cjs darty|poupando|forretas [minutos]');process.exit(1)}
 job(+process.argv[3]||undefined).catch(e=>{console.error('categorias '+process.argv[2]+':',e.message);process.exit(1)})
}
