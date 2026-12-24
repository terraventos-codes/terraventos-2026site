# Raio-X do terreno

App de checagem de terrenos no litoral oeste do Ceará, de Bitupitá a Icaraizinho.

- Raio-X: https://www.terraventos.com/app
- Consulta por município (Acaraú, Cruz, Camocim): https://www.terraventos.com/app/consulta/

HTML, CSS e JavaScript puros, com Leaflet. Não tem build: editar em `public/app` e dar push na `main` já publica.

## Arquivos
| Arquivo | O que faz |
|---|---|
| `public/app/index.html`, `app.css` | Página do Raio-X |
| `public/app/app.js` | Mapa, camadas, análise e resultado |
| `public/app/leitor.js` | Lê KML, PDF, Word e foto no aparelho da pessoa |
| `public/app/consulta/` | Fichas dos municípios e busca dentro das leis |
| `public/app/dados/*.json` | Camadas do mapa. `zeec/` é dividido em blocos de 0,1 grau de longitude |
| `public/app/dados/leis/*.json` | Texto das leis por página e imóveis da União (`spu-*.json`) |
| `public/app/leis/*.pdf` | PDFs para baixar |
| `api/raiox.js` | CAR e embargos ao vivo, e consultas pagas com senha |

## Onde mexer no `app.js`
- `analisa(t)`: cruza o terreno com as camadas e cria cada item com `add(situação, título, resumo, detalhe, fonte, grupo)`.
- `munic(T, m, mar)`: regras de cada prefeitura (zona, lote, ocupação, altura). Mudou uma lei, é aqui, e também em `M` no `consulta/consulta.js`.
- `quadro(R)`: as quatro respostas do topo.
- `PREF`, `SPUC`, `CERT`: listas de documentos. `pedido(R, q)`: texto pronto para a prefeitura e a SPU.
- `CAM`: camadas do mapa. Uma camada nova é um GeoJSON em `dados/` e uma linha em `CAM`.

Situações: `red` alerta, `amb` atenção, `ok` sem registro, `inf` regra, `na` falta verificar.
Grupos: `mun` urbanístico, `amb` ambiental, `spu`, `posse`.

## Regras de negócio
1. Ordem da análise: plano diretor, zoneamento ambiental municipal, ZEEC do estado só onde não há municipal, SPU (linha demarcada ou não) e declaração do município.
2. A declaração do município é a resposta mais segura e aparece sempre.
3. Terreno de marinha pode ser construído se estiver regular na SPU. Aforamento é mais firme; ocupação é precária. Por isso é atenção, não alerta grave. Faixa de praia é alerta grave.
4. Se o mapa municipal é favorável e o do estado marca preservação, mostrar a divergência. Duna, mangue e margem de rio seguem protegidos pelo Código Florestal.
5. Não inventar: sem fonte oficial, a situação é `na`, com a orientação de onde pedir.
6. Toda afirmação leva fonte com link. Texto em português simples, sem juridiquês.
7. Marca: logo oficial em imagem; fontes Alta e Snell Roundhand.

## Consultas pagas
Variáveis de ambiente no Vercel (Production), nunca no código: `RAIOX_SENHA` (12 caracteres ou mais), `REGISTRO_RURAL_KEY`, `INFOSIMPLES_TOKEN`. Depois de salvar, é preciso publicar de novo. Sem elas, o servidor responde `{"erro":"sem_senha"}`. Nenhuma consulta paga foi testada com conta real até 24/12/2026.

## Testes
```
pip install playwright && playwright install chromium
python3 tools/raio-x/teste_raiox.py       # 13 pontos do litoral
python3 tools/raio-x/teste_consulta.py    # três municípios e a busca
python3 tools/raio-x/teste_consulta.py https://www.terraventos.com   # no ar
```
A última linha precisa ser `[]` (nenhum erro na página).

## Refazer os dados
Os scripts leem os arquivos brutos da pasta em `RAIOX_BRUTOS` e gravam em `public/app`. Rodar em ordem, porque o 2 recria os arquivos que o 6 completa.
```
pip install pyshp shapely pyproj numpy pymupdf   # e tesseract com o idioma por
export RAIOX_BRUTOS=/caminho/brutos
python3 tools/raio-x/1_zeec_recorta.py       # shapefiles do ZEEC -> z.pkl
python3 tools/raio-x/2_zonas_municipais.py   # mz_*.json e zeec/*.json
python3 tools/raio-x/3_barrinha_subzonas.py  # subzonas da Lei 2.018/2023, página 27
python3 tools/raio-x/4_cruz_perimetro.py     # perímetro da Lei 651/2019
python3 tools/raio-x/6_leis_e_spu.py         # busca nas leis, SPU e junção de 3 e 4
```
O `5_ocr_tabelas.py` só é preciso quando entra lei escaneada com tabela deitada. Projeção de trabalho: EPSG:31984. No app: EPSG:4326.

Não há script para as camadas `car`, `sigef`, `anm`, `auto`, `emb`, `uc`, `geo`, `agua`, `costa`, `mata`, `rip`, `marinha`, `lpm` e `praia`: foram geradas em conversa a partir das fontes abaixo.

## Fontes
| Dado | Onde |
|---|---|
| ZEEC do Ceará | [Pasta da Sema](https://drive.google.com/drive/folders/1qcQ1_eJ0DYaKsUL5wO0rBq6Mdz-5MFjI). Renomear: 1:25.000 para `zeec/p25.*`, 1:50.000 para `zeec/t50.*` |
| SPU (LPM, LTM, marinha, praia, RIP) | https://geoservicos.inde.gov.br/geoserver/SPU/ows (WFS) |
| CAR ao vivo | https://geoserver.car.gov.br/geoserver/sicar/ows |
| Embargos | https://pamgia.ibama.gov.br/server/rest/services |
| Barroquinha, plano novo | [Pasta oficial](https://drive.google.com/drive/folders/1Vx5eLYpxifvbroDxW_PvZ4HoVj-5xcjn) |
| Leis de Camocim | https://camocim.ce.gov.br/secretarias/ama/ e https://www.camaracamocim.ce.gov.br/leis |
| Leis de Cruz | https://prefeitura.cruz.ce.gov.br/leis/ |
| Leis de Acaraú | https://www.acarau.ce.gov.br/leis.php |

## Limites conhecidos
- Camocim: Guriú, Maceió e Moréias só têm mapa sem coordenadas. Não achei zoneamento ambiental municipal.
- SPU: a base de novembro de 2026 não traz linha em Tatajuba, na beira-mar da sede de Camocim, em Acaraú nem em frente à vila do Preá.
- Cruz: as zonas do Preá (Lei 761/2022) só existem em imagem. A sede de Cruz ficou fora.
- Acaraú: parte das zonas da sede (Lei 2.172/2026) tem polígono com erro e ficou fora.
- Barroquinha: o plano novo aguardava sanção em dezembro de 2026. Quando sair, tirar os avisos em `munic` e `quadro`.
- Itarema: a lei não publica índices de construção.
- Barrinha: subzonas lidas de mapa 1:25.000. Perto do limite, só a prefeitura confirma.
- Leis escaneadas: o texto da busca tem erros de leitura.
