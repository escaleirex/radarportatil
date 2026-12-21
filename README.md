# Radar Portátil

**Produção:** https://radarportatil.escaleira.dev

Comparador universal de portáteis em Portugal, com filtros técnicos avançados, benchmarks Geekbench/Cinebench, comparação lado a lado com partilha via link e exportação em PDF.

## Arranque local

```bash
npm install
npm start
# Abre http://127.0.0.1:4187
```

Variáveis de ambiente opcionais:
- `PORT` (predefinição: `4187`)
- `HOST` (predefinição: `127.0.0.1`)
- `ARDIA_BIN` (opcional, para recolha de ofertas KuantoKusta em macOS com Ardia CLI)

## Testes

```bash
npm test
```

## Fontes (atualização automática a cada 30 min)

- API pública `api.kuantokusta.pt` (`categoryId=3` Portáteis e `categoryId=116` Portáteis Recondicionados) + `kkoffers.cjs`
- `darty.cjs` (API JSON pública Shopify da Darty)
- `pcdiga.cjs` (sitemap oficial + JSON-LD da PCDiga)
- `poupando.cjs` (Poupando.pt)
- `forretas.cjs` (Forretas.com)
- `sapocheck.cjs` (SAPO Check)
- `woo.cjs`, `crawl.cjs` e recolha direta de Globaldata, Rádio Popular, Tek4life, Bitcc, MisterPC e Império Multimédia
- `awin.cjs` (importador opcional de feeds oficiais de afiliados configurados em `feeds.json`)
