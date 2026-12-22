<div align="center">

<img src="docs/icon.svg" width="112" alt="Ícone Radar Portátil">

# Radar Portátil

**Portáteis e outra tecnologia à venda em Portugal, num só lugar: filtros técnicos reais, benchmarks Geekbench e Cinebench, stock verificado e comparações partilháveis por link.**

[![Online](https://img.shields.io/badge/online-radarportatil.escaleira.dev-00765c?style=flat-square)](https://radarportatil.escaleira.dev)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)](package.json)
[![Lojas](https://img.shields.io/badge/lojas-80%2B%20em%20PT-182a36?style=flat-square)](#fontes-e-ritmo-de-atualização)
[![Atualização](https://img.shields.io/badge/atualização-30%20em%2030%20min-00765c?style=flat-square)](#como-funciona)

[**Abrir em produção**](https://radarportatil.escaleira.dev) · [O que faz](#o-que-faz) · [Como funciona](#como-funciona) · [Arranque local](#arranque-local)

<img src="docs/screenshots/hero.png" width="880" alt="Catálogo e filtros técnicos do Radar Portátil">

</div>

O **Radar Portátil** é uma aplicação web leve em Node.js e HTML/JS puro (sem frameworks pesados) que agrega, normaliza e compara milhares de portáteis de mais de **80 lojas portuguesas e ibéricas**.

Cruza preços e ofertas de recolha direta e agregadores abertos, extrai especificações completas (RAM, SSD, ecrã, painel, Hz, peso, bateria, material do chassis, CPU/GPU) e associa cada processador às pontuações reais de **Geekbench 6.7**, **Geekbench 6.4** e **Cinebench R23** — atualizando-se sozinho de 30 em 30 minutos.

## Categorias

O separador **Portáteis** é a página inicial e tem os filtros técnicos e benchmarks descritos abaixo. Os restantes abrem em `/?cat=<id>`, cada um com os seus filtros, comparação, partilha e melhores descontos:

`desktops` · `telemoveis` · `tablets` · `televisoes` · `monitores` · `fones` · `colunas` · `gira-discos` · `consolas` · `componentes` · `carregadores` · `cabos` · `docks` · `discos` · `webcams` · `microfones` · `perifericos` · `lego` · `vinis` · `cds` · `instrumentos` · `grandes-eletrodomesticos` · `pequenos-eletrodomesticos`

`categorias.cjs` classifica cada produto pelo primeiro substantivo do título e grava em `imports/cat/<categoria>.<fonte>.json`, sem tocar nos dados de portáteis. As fontes são DARTY e MEO (stock verificado) e Poupando.pt (Worten, PCDIGA, Rádio Popular, CHIP7, NovoAtalho, Globaldata, Euronics, Chipman…, stock por confirmar). O Poupando limita os pedidos por minuto, por isso o catálogo completo é percorrido de forma rotativa ao longo de cerca de um dia.

As categorias estão em grupos (`GROUPS` no `index.html`) e cada uma abre em subcategorias pelo endereço `/?cat=componentes&tipo=Placa gráfica`.

## O que faz

| | |
| --- | --- |
| **Catálogo unificado, pesquisa tolerante e filtros flexíveis**: pesquisa instantânea com *debounce*, tolerância a gralhas e normalização de termos (`rtx4060`, `1tb`↔`1000gb`), mais filtros técnicos reais (preço, diagonal `13″`–`18″`, `60`–`240 Hz`, `OLED`/`IPS`, resolução, RAM, SSD, peso, `Wh`, alumínio, tátil, conversível e loja física) com relaxamento automático quando faltam campos técnicos nas fichas. | <img src="docs/screenshots/hero.png" alt="Pesquisa e filtros técnicos"> |
| **Melhores deals do dia**: botão direto no cabeçalho que analisa milhares de modelos e destaca os maiores descontos reais face à mediana entre lojas, o melhor preço/desempenho (pontos Geekbench por 100 €), destaques **OLED**, **Gaming** e opções **até 700 €**, com comparação dos 4 melhores num clique. | <img src="docs/screenshots/deals.png" alt="Modal Melhores deals do dia"> |
| **Comparação lado a lado com partilha via link e PDF**: seleciona até 12 portáteis, abre cada loja diretamente a partir do nome do modelo, compara especificações em 25 grupos (com opção **Só diferenças** e destaque automático dos melhores valores), exporta em **PDF** ou gera um **link permanente** (`/?c=<id>`). | <img src="docs/screenshots/compare.png" alt="Comparação lado a lado expandida"> |
| **Ficha completa e agrupamento por modelo**: agrupa ofertas da mesma referência (por EAN ou part-number), mostra galeria de fotos, todas as lojas ordenadas por prioridade de stock e preço, e link direto para cada loja. | <img src="docs/screenshots/product.png" alt="Ficha detalhada do portátil"> |

### Benchmarks e desempenho relativo

- Identificação automática da CPU a partir dos títulos e fichas técnicas (Intel Core Ultra, AMD Ryzen AI, Apple Silicon M1–M5 e Snapdragon X/X2).
- Ordenação por **melhor desempenho por euro**, **melhor multi-core**, **melhor single-core** ou **melhor CPU geral**.
- Filtro relativo: escolhe uma CPU de referência (por exemplo, **Apple M5 10-Core**) e mostra apenas portáteis que a batem em single-core, multi-core ou ambos.

### Transparência de stock

O Radar distingue sempre entre stock verificado diretamente na loja e preços recolhidos via comparadores:

- **Em stock / Stock limitado / Sem stock** — apenas quando confirmado diretamente na API ou ficha da loja.
- **Por confirmar** — sempre que o preço vem de um agregador (KuantoKusta, Poupando.pt, Forretas.com ou SAPO Check) ou sem confirmação recente. Nunca inventa `"Em stock"`.

### Comparações partilháveis via link

Carregar em **Partilhar** guarda a seleção (`POST /share`) com um identificador curto (`/?c=<id>`) e copia o link público (`https://radarportatil.escaleira.dev/?c=...`).

- Quando alguém abre o link, o Radar carrega automaticamente as ofertas vivas mais recentes (por URL ou EAN) e abre a comparação em ecrã largo.
- Se alguma oferta tiver expirado desde a partilha, o snapshot guardado mantém a coluna visível marcada como *Por confirmar*, pelo que um link partilhado nunca parte.
- Mesmo correndo em `localhost`, o botão **Partilhar** reencaminha o registo para `PUBLIC_ORIGIN` (`https://radarportatil.escaleira.dev`) para que o link copiado funcione para qualquer pessoa.

## Como funciona

```mermaid
flowchart LR
    KK[api.kuantokusta.pt<br/>cat 3 + cat 116] --> Server[server.js]
    Direct[Globaldata · Rádio Popular<br/>Tek4life · Bitcc · MisterPC · Império] --> Server
    Darty[darty.cjs<br/>API JSON Shopify] --> Imports[imports/*.json]
    PCDiga[pcdiga.cjs<br/>Sitemap + JSON-LD] --> Imports
    Agg[poupando.cjs · forretas.cjs<br/>sapocheck.cjs] --> Imports
    Woo[woo.cjs · crawl.cjs · awin.cjs] --> Imports
    Imports --> Server
    Sellers[sellers.json + specs.json] --> Server
    NB[nb + scores.json<br/>Geekbench / Cinebench] --> Server
    Server --> API[/api gzip + cache<br/>/specs · /share]
    API --> UI[index.html + export.js]
```

- **Sem scraping agressivo nem bypass anti-bot:** cada coletor usa APIs JSON públicas, sitemaps oficiais ou comparadores abertos com ritmo suave e pára imediatamente se encontrar `403`/`429` ou proteções CAPTCHA.
- **Deduplicação automática:** ofertas duplicadas entre agregadores para a mesma loja e URL são fundidas mantendo a oferta direta verificada ou o menor preço disponível.
- **Rápido em produção:** `/api` é pré-comprimido em **gzip** e mantido em cache em memória até haver alteração em `offers.json`, `sellers.json`, `specs.json` ou `imports/`.

## Fontes e ritmo de atualização

O servidor agenda todas as atualizações de forma automática e não bloqueante:

| Fonte / Script | Método | Lojas cobertas | Stock | Frequência |
| --- | --- | --- | --- | --- |
| `server.js` (`refresh`) | API pública KK (`cat 3` novos + `cat 116` recondicionados) + HTML/JSON direto | KuantoKusta base, Globaldata, Rádio Popular, Tek4life, Bitcc, MisterPC, Império Multimédia | Verificado nas lojas diretas | 30 min |
| `darty.cjs` | API JSON pública Shopify (`/collections/portateis/products.json`) | DARTY | Verificado (`Em stock` / `Sem stock`) | 30 min |
| `pcdiga.cjs` | Sitemap oficial + JSON-LD | PCDIGA | Verificado (`InStock` / `OutOfStock`) | 30 min |
| `meo.cjs` | Sitemap oficial (`loja.meo.pt/sitemap.xml`) + JSON-LD | MEO Loja Online | Verificado (`InStock` / `OutOfStock`) | 30 min |
| `poupando.cjs` | JSON Next.js público | Worten, PCDIGA, Rádio Popular, CHIP7, Chipman, Clickfiel, Globaldata, Euronics | Por confirmar | 30 min |
| `categorias.cjs darty` | API JSON pública Shopify | DARTY, restantes categorias | Verificado | 30 min |
| `categorias.cjs poupando` | JSON Next.js público, 40 pedidos/min | Lojas do Poupando, restantes categorias | Por confirmar | rotativo, ~1 dia |
| `lojas.cjs discos` | API JSON pública Shopify | Flur, Groovie Records (vinis e CDs) | Só artigos disponíveis | 3 h |
| `lojas.cjs lego` | API JSON pública Shopify | Brincatoys (LEGO) | Só artigos disponíveis | 3 h |
| `lojas.cjs musifex` | Listagens públicas | Musifex (instrumentos) | `Em stock` se estiver em loja, senão por confirmar | 3 h |
| `lojas.cjs apis` | Shopify `/products.json` e WooCommerce Store API | 44 lojas (lista `APIS`): Tek4life, iStore, GMS Store, 112 Computador, PC Central, Império Multimédia, Megaonline, Brickstore, Porto Calling, Discos do Baú, Woodbrass, Keychron, UGREEN… | Só artigos disponíveis | 3 h |
| `fichas.cjs` | Sitemap oficial + dados estruturados da ficha (JSON-LD, microdados, OpenGraph), respeitando o `robots.txt` | Lista `SHOPS`: Worten, CHIP7, Globaldata, PCDIGA, Auchan, Rádio Popular, Euronics, Expert, NovoAtalho, Clickfiel, Mauser, Conforama, Egitana, Salão Musical… | O que a ficha anuncia | contínuo, cada ficha ~18 h |
| `categorias.cjs forretas` | Fichas públicas da Forretas, só a oferta da Fnac com link direto (a Fnac recusa o browser do servidor) | Fnac, exceto música | Por confirmar | 20 min |
| `navegador.cjs` | Listagens públicas em separadores de fundo do Ardia (no Mac com a app aberta, ou no servidor com o serviço `ardia-headless`); pára se surgir uma verificação anti-robô | Fnac, El Corte Inglés, Muziker, CDGO, Toys"R"Us, LEGO, Madrid Hifi | O que a listagem anuncia | 6 h |
| `forretas.cjs` | Páginas públicas + JSON-LD | Fnac Portugal, Pc Componentes, Worten, Rádio Popular, Globaldata, Hipermercado, Digibest, etc. | Por confirmar | 30 min |
| `sapocheck.cjs` | Páginas públicas + JSON-LD | NovoAtalho, MHR, PCDIGA, CHIP7, Rádio Popular, Globaldata, Worten, Auchan, Fnac, Castro Electrónica, El Corte Inglés | Por confirmar | 30 min |
| `woo.cjs` / `crawl.cjs` | WooCommerce Store API / sitemaps | Clever, 112 Computador, Megaonline, PCBEM, Shopinpex, Oportunidade 24, You Get, MEO, Funky Smart, etc. | Verificado | 8–20 min |
| `icecat.cjs` | API aberta Open Icecat, por EAN ou referência do fabricante | Fichas técnicas oficiais dos portáteis que não as têm (`icecat.json`) | — | 30 min |
| `kkoffers.cjs` | Passagem única via Ardia CLI (opcional em macOS) | 70+ vendedores KuantoKusta + fichas técnicas em 25 grupos (`specs.json`) | Por confirmar | 30 min |
| `awin.cjs` | Feeds CSV / CSV.gz oficiais (`feeds.json`) | Fnac Portugal, Worten, Pc Componentes (quando configurados) | Conforme feed | 30 min |

O `navegador.cjs` só corre no Mac. Para as lojas dele chegarem também ao servidor, cria `.sync-target` (ignorado pelo git) com o destino `rsync` na linha 1 (`maquina:/caminho/radarportatil`) e, opcionalmente, o comando `ssh` na linha 2. Sem esse ficheiro nada é enviado.

## Arranque local

Requer **Node.js 20+** e `curl`.

```sh
git clone https://github.com/escaleirex/radarportatil.git
cd radarportatil
npm ci
npm start
```

Abre `http://127.0.0.1:4187`. Na primeira execução o servidor cria automaticamente `imports/` e `tmp/` e começa a popular o catálogo. Para recolher imediatamente as fontes externas sem esperar pelo primeiro ciclo de 30 minutos:

```sh
node darty.cjs
node pcdiga.cjs
node poupando.cjs
node forretas.cjs
node sapocheck.cjs
```

### Variáveis de ambiente

| Variável | Predefinição | Descrição |
| --- | --- | --- |
| `PORT` | `4187` | Porta HTTP do servidor |
| `HOST` | `127.0.0.1` | Endereço de bind |
| `PUBLIC_ORIGIN` | `https://radarportatil.escaleira.dev` | Origem usada nos links gerados pelo botão **Partilhar** |
| `ARDIA_BIN` | `/Users/escaleira/.local/bin/ardia` | Opcional (macOS); se ausente, `kkoffers.cjs` termina sem erro e mantém `sellers.json` |

<details>
<summary>Feeds oficiais de afiliados (Awin)</summary>

Para importar o catálogo integral oficial de lojas com proteção anti-bot (como a Fnac Portugal) ou complementar Worten e PcComponentes:

1. Gera o URL do Data Feed (`.csv` ou `.csv.gz`) no painel da Awin (*Tools → Product Feeds*).
2. Edita `feeds.json`, cola o URL e muda `"enabled": true`.
3. O `awin.cjs` corre automaticamente de 30 em 30 minutos (ou manualmente via `node awin.cjs`).

</details>

<details>
<summary>Endpoints HTTP</summary>

| Endpoint | Descrição |
| --- | --- |
| `GET /` | Interface web (`index.html`, gzip) |
| `GET /api` | Catálogo completo enriquecido + pontuações CPU (`gzip` + cache) |
| `GET /api?cat=<id>` | Catálogo de outra categoria |
| `GET /cats` | Subcategorias e contagens, para o menu de categorias |
| `GET /specs?ids=a,b` | Fichas técnicas detalhadas em 25 grupos para até 40 IDs |
| `POST /share` | Guarda uma comparação e devolve `{ id, url }` |
| `GET /share/:id` | Devolve uma comparação partilhada (`urls` + snapshots) |
| `GET /img?u=https://...` | Proxy seguro de imagens para geração de PDF sem erros CORS |
| `GET /brand/:slug` | Ícones SVG das marcas (`simple-icons`) |

</details>

## Testes e desenvolvimento

Com o servidor a correr em `127.0.0.1:4187`:

```sh
npm test
```

Corre:
- `categorias.test.cjs` — classificação de produtos por categoria (não precisa do servidor)
- `ficha-filtros.test.cjs` — leitura da ficha técnica para os filtros (não precisa do servidor)
- `stock.test.cjs` — regras de validação de stock (`Em stock`, `Sem stock`, `Por confirmar`)
- `seller.test.cjs` — integridade das cotações por vendedor e ausência de stock inventado
- `size.test.cjs` — extração de diagonais de ecrã (polegadas e cm)
- `verify.cjs` — teste end-to-end da interface em JSDOM (filtros, ordenação, modal, comparação, benchmarks)

Para reconstruir o bundle de exportação PDF (`export.js`) após alterar `export.mjs`:

```sh
npx esbuild export.mjs --bundle --format=iife --global-name=RadarPDF --outfile=export.js
```

## Privacidade

- Sem contas de utilizador, sem cookies de rastreio e sem analytics.
- Os filtros e a comparação local ficam apenas em `localStorage` no teu browser.
- Só quando carregas em **Partilhar** é que a lista de portáteis selecionados é guardada no servidor (`shares.json`) para gerar o link público.

## Produção

A instância pública em **[radarportatil.escaleira.dev](https://radarportatil.escaleira.dev)** corre em Debian (`systemd --user`) atrás de um **Cloudflare Tunnel**, servida diretamente por `server.js` sem proxy intermédio, com atualização automática a cada *push* em `main` (webhook GitHub assinado em `/hooks/deploy` + fallback `systemd` timer).
