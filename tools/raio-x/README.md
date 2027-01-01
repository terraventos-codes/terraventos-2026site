# Raio-X do terreno

App de checagem de terrenos no litoral oeste do Ceará, de Bitupitá a Icaraizinho.

- Mapa e Raio-X: https://www.terraventos.com/app
- Leis por município (Acaraú, Cruz, Camocim): https://www.terraventos.com/app/consulta/

As duas páginas pedem a senha da equipe. A senha não está em nenhum arquivo: quem tem, passa por fora.

HTML, CSS e JavaScript puros, com Leaflet. Não tem build: editar em `public/app` e dar push na `main` já publica.

## Arquivos
| Arquivo | O que faz |
|---|---|
| `public/app/index.html`, `app.css`, `home.css` | Home: mapa, busca, filtros, envio de arquivo e fontes |
| `public/app/porta.js` | Porta de entrada: a senha vira a chave que abre `dados/privado.bin`; depois pede a lista interna ao servidor |
| `public/app/termos/index.html` | Aviso legal e termos de uso completos. Página aberta. O resumo com o botão Aceitar está no `porta.js` (versão na constante `TV`) |
| `public/app/home.js` | Pinos (à venda, em análise, informativo), cartões, filtros, busca e lista de fontes |
| `public/app/app.js` | Camadas, análise e resultado |
| `public/app/leitor.js` | Lê KML, PDF, Word e foto no aparelho da pessoa |
| `public/app/consulta/` | Fichas dos municípios e busca dentro das leis |
| `public/app/dados/*.json` | Camadas do mapa. `zeec/` é dividido em blocos de 0,1 grau de longitude |
| `public/app/dados/leis/*.json` | Texto das leis por página e imóveis da União (`spu-*.json`) |
| `public/app/leis/*.pdf` | PDFs para baixar |
| `public/app/dados/venda.json` | Anúncios visíveis no site (público) |
| `public/app/dados/privado.bin` | Vazio. Só serve para conferir a senha. A lista interna não fica no repositório |
| `public/app/dados/atencao.json` | Áreas com disputa de matrícula ou posse, com fontes |
| `public/app/dados/fontes.json` | Lista "De onde vêm os dados" da home |
| `api/raiox.js` | CAR e embargos ao vivo, e consultas pagas com senha |

## Como a tela está organizada
- **Primeira tela**: só o campo do link do Google Maps e o botão Enviar arquivo. É o uso principal.
- **Avançado**, em blocos fechados e no menu: lista de terrenos, desenhar ou colar texto, camadas, fontes e leis.
- **Toque no mapa**: abre uma folha sobre o mapa (`#sel`) com o que existe no ponto. Nada de pular para outra parte da página.
- Link curto do Maps (`maps.app.goo.gl`) não traz coordenada: o `api/raiox.js` (`?a=mapa&u=`) segue o redirecionamento, só para endereços do Google.

## Os três grupos do mapa
- **À venda** (pino redondo): anúncios do site. Os ocultos no site só aparecem depois da senha.
- **Em análise** (losango): terrenos que estamos avaliando. Ficam em `terrenos.json`, na pasta do Drive "RAIO-X DO TERRENO - HAND-OFF", e entram no site só cifrados.
- **Informativo** (tracejado): áreas com disputa de terra e imóveis com matrícula certificada no Incra (SIGEF).

A cor da borda do pino mostra a documentação: verde para matrícula ou título do Idace, âmbar para posse ou escritura pendente, escuro quando não foi informada.

## Abrir o app já com um terreno (link)
O que vem depois do `#` não vai para o servidor. Serve para o atalho do iPhone, para o Claude e para mandar um terreno a alguém da equipe.
- `/app#f=<arquivo em base64>`: KMZ, KML, PDF, Word ou foto. O app descobre o tipo e lê como se fosse enviado pelo botão.
- `/app#c=lon,lat;lon,lat;lon,lat&n=Nome`: contorno do terreno (aceita também lat,lon).
- `/app#p=lat,lon&n=Nome`: um ponto.

Não ponha nome de pessoa nem CPF em `n`. Arquivo grande no link pode não abrir no iPhone: para PDF pesado, use o botão de envio.

## Senha e dados internos
- **Lista interna (terrenos em análise e anúncios ocultos): fica no servidor, fora do repositório.** O `7_mapa.py` grava `interno.b64` (lista compactada e cifrada) e `interno.v` (conferidor da senha) na pasta `RAIOX_SAIDA`. Os dois vão para as variáveis `RAIOX_INTERNO` e `RAIOX_INTERNO_V` do projeto `terraventos-2026site` no Vercel (Production), e é preciso publicar de novo para valerem. Depois que a senha abre a porta, o app manda ao `/api/raiox` uma prova tirada da chave; o servidor confere e devolve a lista cifrada, que o navegador abre. Sem as variáveis, o app abre normalmente e avisa "lista interna ainda não publicada". Para atualizar a lista: editar o `terrenos.json` do Drive, rodar o `7_mapa.py` e trocar o valor de `RAIOX_INTERNO`.
- **Registro de visitas.** A entrada pede e-mail. A cada entrada, visita e aceite do aviso, o app chama `/api/raiox` com `a:'visita'`, e o servidor grava e-mail, página, evento, tipo de aparelho e data na tabela `raiox_visitas` do Supabase (variáveis `VITE_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`, as mesmas do blog). Com `RAIOX_INTERNO_V` no ar, só grava quem abriu a porta com a senha. A tabela precisa ser criada uma vez, no SQL Editor do Supabase:
  ```sql
  create table if not exists public.raiox_visitas (
    id bigint generated always as identity primary key,
    criado_em timestamptz not null default now(),
    email text not null, pagina text, evento text, aparelho text, conferido boolean
  );
  alter table public.raiox_visitas enable row level security;  -- sem políticas: só o servidor lê e grava
  ```
  Para ver o registro: Supabase, Table Editor, `raiox_visitas`. O e-mail não é conferido (a pessoa pode digitar qualquer um).
- A porta é feita no navegador, e a senha pode ser testada por quem baixar o `privado.bin`: escolha senha longa. Camadas, leis e anúncios públicos continuam acessíveis por link direto.
- O repositório é público e o histórico não se apaga: nunca grave a senha, nem `terrenos.json` em claro. Não ponha nome de vendedor, CPF ou contrato nem dentro do arquivo cifrado.
- Para trocar a senha: apague `dados/porta.json`, rode o `7_mapa.py` com a senha nova e publique. Quem já entrou precisa entrar de novo.
- Para incluir ou corrigir um terreno em análise: edite `terrenos.json` (baixado do Drive), rode o `7_mapa.py` e devolva o arquivo ao Drive.

## Contas e convites (MVP)
Quem não é da equipe entra com conta própria. Arquivos: `public/app/conta.js` (telas), `api/conta.js` (servidor), `api/_cofre.js` (onde os dados ficam), `public/app/admin/` (painel).
- **Entrada sem senha.** A pessoa informa o e-mail e recebe um código de 6 números, que vale 15 minutos e aceita 5 tentativas. A sessão dura 30 dias no aparelho. O e-mail sai pela Brevo (`BREVO_API_KEY`, remetente info@terraventos.com).
- **Cadastro com aprovação.** "Pedir acesso" pede nome, e-mail, Instagram ou LinkedIn e perfil. Depois do código, o cadastro fica "aguardando" e os administradores recebem um e-mail. A aprovação é feita em `/app/admin/` e dispara o e-mail de liberação.
- **Administradores.** E-mails da variável `RAIOX_ADMINS` do Vercel (separados por vírgula). Sem ela, vale `info@terraventos.com`. Administrador entra pelo mesmo caminho (e-mail e código) e já entra aprovado; o painel aparece no menu.
- **Convite.** Cada conta tem um código de 6 caracteres e o link `/app/?ref=CÓDIGO`. O painel mostra quem convidou quem; a pessoa vê só a contagem em "Minha conta e convites". Ainda não há recompensa ligada ao convite.
- **Captura de contatos.** O cadastro pede WhatsApp e as perguntas do perfil (`perguntas()` no `conta.js`, conferidas por `qualifica()` no `api/_crm.js`). No resultado, o cartão "E agora?" (`prox()` e `ligaProx()` no `app.js`) e, em Minha conta, "Indique e ganhe" mandam a ação `sinal` ao `api/conta.js`: `analise` e `pesquisa` só ficam na ficha (`ev`, 20 mais recentes); `comprar` e `vender` gravam em `ct/` e `indica_cliente` e `indica_terreno` em `in/`, com e-mail para a equipe. Nunca use a pasta `l/` do cofre: é a dos limites por dia. Cada conta confirmada é copiada para a pasta "Raio-X do litoral" da Brevo (`api/_crm.js`: listas por perfil e campos `RAIOX_*`; os últimos seis sinais vão em `RAIOX_EVENTOS`, um por trecho, com ponto e vírgula). Nome e telefone de pessoa indicada não vão para a Brevo. Teste local: a Brevo de mentira do `servidor_teste.mjs` responde em `/__crm`.
- **Advogados que atuam na região.** No fim do resultado há uma lista neutra (`public/app/advogados.js`), lida de `public/app/dados/advogados.json`: ordem alfabética, sem destaque, com a inscrição na OAB e os contatos do próprio advogado. O clique vai direto para ele (WhatsApp, e-mail ou site); nada passa pelo servidor. A Terra Ventos não indica nem intermedeia, porque a OAB pune o advogado que capta cliente por terceiro ou divide honorários. Para incluir alguém, acrescente um item no JSON com `nome`, `oab`, `cidade`, `areas`, `whatsapp` (só números, com 55), `email`, `site` e, se ele pagar para constar, `anuncio: true`. Só entra quem autorizou; item sem `nome` ou sem `oab` é ignorado. O formulário de pedido de laudo saiu do app em 26/12/2026; a ação `laudo` do `api/conta.js` e a seção do painel continuam no servidor, sem botão que leve a elas.
- **Sem plano pago.** O plano profissional e o botão de pagamento foram retirados em 25/12/2026, a pedido do Bernardo: por enquanto a ferramenta é gratuita e segue em teste. Cadastros antigos podem ter os campos `plano`, `pedido` e `pago` no cofre; nada mais os lê.
- **Onde ficam os dados.** Em arquivos JSON no bucket privado `raiox-contas` do Supabase Storage, criado sozinho na primeira gravação, com as variáveis que o blog já usa. Não há tabela para criar. Só o servidor lê e grava. É solução de MVP: com acesso ao banco, passar para tabelas.
- **Equipe.** A senha continua valendo em "Sou da equipe Terra Ventos" (link direto: `/app/?equipe`). Conta de convidado nunca recebe a lista interna e não vê o grupo "Em análise". Sem a tabela `raiox_visitas`, as visitas da equipe também vão para o cofre e aparecem no fim do painel.
- **Teste.** `python3 tools/raio-x/teste_conta.py` sobe o `servidor_teste.mjs` (funções de verdade, Supabase e Brevo de mentira, só em 127.0.0.1) e confere servidor e telas. Para conferir o cofre no ar sem criar conta: `curl -X POST https://www.terraventos.com/api/conta -H 'Content-Type: application/json' -d '{"a":"saude"}'`.
- Mudou o texto de `/app/termos/`? Mude a versão ali e a constante `TV` no `porta.js`: todos aceitam de novo.

## Idiomas
`public/app/i18n.js` guarda os textos da entrada, do cadastro, da conta, do aviso resumido e da lista de advogados em português, inglês, espanhol, francês e italiano. Uso no código: `Idi.t('chave', {variavel: valor})`; chave sem tradução cai no português.

**Kite Coast Land Report (`public/kite-coast-land-report/`).** Isca em inglês para compradores de fora. `index.html` é a página curta de cadastro; `issue-NN/index.html` é o relatório completo (sem indexação), que vira os PDFs `kite-coast-land-report-NN-eur.pdf` e `-usd.pdf`, liberados depois que a pessoa manda o formulário (que cai no `/api/brevo`). Tudo é gerado: `python3 tools/raio-x/14_relatorio.py [edição] --pdf` lê os arquivos de mercado, busca o câmbio no Banco Central (`cambio.json`) e escreve as duas páginas e os PDFs, com as frases acompanhando os números. Não edite os HTML à mão; mude o gerador. `report.css`, `report.js` e `img/` não são gerados. Os valores saem em reais no HTML (`data-v`) e o `report.js` troca para euro ou dólar. Só entram medianas e contagens; anúncio de terceiro nunca aparece com nome ou link. Em inglês o produto se chama **X-Ray**.

**Interior do app em inglês (`public/app/traduz.js` e `public/app/dados/idi-en.json`).** O mapa, o resultado, Preços, Simulador e Leis não usam chaves: o `traduz.js`, carregado no `<head>` logo depois do `cedo.js`, troca os textos na tela depois que eles aparecem (nós de texto, `placeholder`, `title`, `aria-label`, `alt` e o título da aba) usando o dicionário `idi-en.json`, que é `"texto em português": "texto em inglês"`. Só liga quando o idioma da pessoa é inglês; em português não faz nada. Regras do dicionário:
- Números viram `#` na chave e na tradução (`"# pontos para conferir"`), e saem no formato inglês (1.185 vira 1,185). Número colado em barra (data, número de lei) fica como está. `{1}`, `{2}` pegam um número pela posição.
- A lista `"~"` guarda padrões com expressão regular para textos com nome de lugar (`["^(.+) no mapa$", "$1 on the map"]`).
- Texto que mora no CSS (`content:"..."`) é traduzido no fim do `tema.css`, com `html[lang=en]`.
- O que não está no dicionário continua em português: títulos dos anúncios, endereços e o texto das leis ficam assim de propósito.
- **Ao criar ou mudar um texto do app**, rode `python3 tools/raio-x/teste_idioma.py --lista /tmp/falta.json`: o arquivo lista o que apareceu na tela sem tradução. Acrescente as linhas novas no `idi-en.json`. Para outro idioma, crie `idi-es.json` (ou fr, it) e ligue em `TEM` no `traduz.js`.
- Um trecho que nunca deve ser traduzido leva o atributo `data-pt` no elemento.
- **Qual idioma abre.** `?lang=en` (ou `es`, `fr`, `it`, `pt`) no endereço; senão, a escolha guardada no aparelho; senão, o idioma do navegador. O seletor fica na entrada e em "Minha conta".
- **E-mails.** O código de entrada e o aviso de liberação saem no idioma da pessoa (tabela `EM` no `api/conta.js`). Os e-mails para a equipe são sempre em português.
- **O que não foi traduzido.** A análise do terreno, as leis, a consulta por município, o painel e o aviso legal completo. Tradução de conclusão jurídica pede revisão de quem conhece os termos em cada língua.
- As traduções foram escritas sem revisão de nativo. Antes de campanha em outro idioma, vale uma leitura de quem fala a língua.

## Vigia das fontes
`api/vigia.js` relê, nos dias 1 e 15 de cada mês (cron no `vercel.json`, 9h UTC), as páginas oficiais listadas em `public/app/dados/vigia.json` e compara com a leitura anterior, guardada no cofre em `g/`.
- **O que ele compara.** O texto que uma pessoa leria na página (sem scripts nem marcação). Em arquivo que não é texto, o tamanho e a data informados pelo servidor. Lei nova numa lista de leis aparece no aviso como "texto novo".
- **O que ele faz.** Manda um e-mail aos administradores a cada rodada (o que mudou, o que não conseguiu ler) e mostra tudo no painel `/app/admin/`. **Não altera dado do app**: a atualização continua sendo feita por uma pessoa, que depois marca a fonte como revisada.
- **O que ele não faz.** Não lê pasta do Google Drive (itens com `"manual": true`) e não procura fonte nova sozinho: isso é pesquisa, feita à parte.
- **No app.** "Sobre os dados" mostra a data da última conferência (`GET /api/vigia?a=estado`).
- **Rodar fora de hora.** `GET /api/vigia` (no máximo uma vez a cada 20 horas). Com a variável `CRON_SECRET` no Vercel, só o cron dispara.
- Página que muda sozinha a cada visita (contador, data do dia) gera alerta falso: tire do `vigia.json` ou troque por um endereço mais estável.
- **Rodapé não conta.** Linha de direitos autorais e ano solto (`ruido()` no `api/vigia.js`) fica fora da comparação: a virada do ano não vira alerta. Alerta antigo que era só rodapé baixa sozinho na rodada seguinte.
- **Pautas para o blog.** `GET /api/vigia?a=pautas` é público e lista as fontes que mudaram nos últimos 120 dias, com o texto novo e se já foram revisadas. O `tools/raio-x/PAUTAS-BLOG.md` diz ao agente do blog onde ler esse e os outros dados (contexto, preços, índices) e as regras de uso.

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
export RAIOX_PORTA='a senha da equipe'     # só no terminal, nunca em arquivo
RAIOX_SAIDA=/pasta/de/fora python3 tools/raio-x/teste_home.py   # 24 cenários de uso; o teste faz o papel do servidor com o interno.b64 dessa pasta
python3 tools/raio-x/teste_raiox.py       # 13 pontos do litoral
python3 tools/raio-x/teste_consulta.py    # três municípios e a busca
```
A última linha precisa ser `[]` (nenhum erro na página). Os testes rodam no computador, em 127.0.0.1. No ar, confira à mão.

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
python3 tools/raio-x/8_prea_zonas.py         # zonas do Preá (Lei 761/2022) dentro do mz_cruz.json
python3 tools/raio-x/9_docs_e_fontes.py      # orla, portarias e apresentações na busca; fontes.json
python3 tools/raio-x/10_outros_municipios.py # leis e imóveis da União de Itarema, Amontada, Barroquinha e Jijoca (OCR; guarda o texto em RAIOX_BRUTOS/ocr)
python3 tools/raio-x/11_infra.py             # rodovias, aeródromos e parques eólicos -> infra.json
npx -y tsx tools/raio-x/7_imoveis.mts > /tmp/imoveis.json      # lê os anúncios do site
RAIOX_PORTA='senha' RAIOX_PRIVADO=/pasta/com/terrenos.json RAIOX_SAIDA=/pasta/de/fora python3 tools/raio-x/7_mapa.py   # venda.json, atencao.json e a lista interna cifrada (fora do repositório)
```
O 8 e o 9 vêm depois do 6, porque o 2 e o 6 recriam os arquivos que eles completam.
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
| Leis de Jijoca | https://www.jijocadejericoacoara.ce.gov.br/leis.php e https://www.cmjijocadejericoacoara.ce.gov.br/leis |
| Leis de Itarema | https://www.itarema.ce.gov.br/leis.php (plano de 2023: id=1726) |
| Leis de Amontada | https://camaraamontada.ce.gov.br/leis (956 a 959 e 1000) |
| Rodovias | INDE, camadas `DNIT:cide_2024_25` (estaduais) e `DNIT:snv_202507a` (federais) |
| Aeródromos | INDE, camada `MPOR:cadastrodeaerodromoscivispublicos` |
| Parques eólicos | https://dadosabertos.aneel.gov.br, conjunto SIGA, arquivo `siga-empreendimentos-geracao.csv` |
| Imóveis da União (RIP) | INDE, camada `SPU:qualificageo_26_nov_787174_publico_inde` |

## Limites conhecidos
- Zonas do Preá: o mapa da Lei 761/2022 é imagem. O encaixe tem erro de 20 a 40 m; perto do limite entre zonas, só a prefeitura responde.
- Áreas com disputa de terra: o desenho é aproximado (perímetro urbano ou círculo), porque as matrículas 1508 (Tatajuba) e 26 (Preá) não têm mapa público.
- Títulos do Idace: não há mapa público dos lotes titulados. As listas de entrega têm nome e CPF e por isso não entram no app. O que cada terreno em análise tem (título, posse, matrícula) vai no campo `doc` do `terrenos.json`.
- Anúncios sem coordenada: o pino fica na localidade, marcado como posição aproximada.
- Camocim: Guriú, Maceió e Moréias só têm mapa sem coordenadas. Não achei zoneamento ambiental municipal.
- SPU: a base de novembro de 2026 não traz linha em Tatajuba, na beira-mar da sede de Camocim, em Acaraú nem em frente à vila do Preá.
- Cruz: as zonas do Preá (Lei 761/2022) só existem em imagem. A sede de Cruz ficou fora.
- Acaraú: parte das zonas da sede (Lei 2.172/2026) tem polígono com erro e ficou fora.
- Barroquinha: o plano novo aguardava sanção em dezembro de 2026. Quando sair, tirar os avisos em `munic` e `quadro`.
- Itarema: os índices vêm do plano de 2023 (Lei Complementar 891/2023, anexo XX). O mapa das zonas só existe em PDF e o app ainda não o lê.
- Jijoca: os quadros de índices da Lei Complementar 109/2017 são tabelas escaneadas. A ficha manda abrir o PDF, sem repetir números.
- Rodovias: o eixo vem do cadastro do DNIT e pode estar deslocado alguns metros; a regra avisa, não mede a faixa de domínio.
- Aeroportos: o aviso só aparece a até 5 km do aeródromo. O de Jericoacoara fica a uns 10 km do Preá, fora da faixa de 9 km que o app cobre.
- Parques eólicos: a ANEEL publica um ponto por parque, não cada torre. Linhas de transmissão não entram: os serviços da ANEEL (SIGEL) e da EPE não responderam em 25/12/2026.
- Sem base pública utilizável em 25/12/2026: erosão da costa (o geoservidor da Sema, PEDEA, recusou a conexão), licenças da Semace por terreno, processos judiciais por imóvel, loteamentos aprovados e áreas de Reurb em mapa.
- Barrinha: subzonas lidas de mapa 1:25.000. Perto do limite, só a prefeitura confirma.
- Leis escaneadas: o texto da busca tem erros de leitura.


## Menu do topo, Preços, Simulador e Top picks

O cabeçalho de todas as páginas do app tem o menu `.abas` (Raio-X, Preços, Simulador, Leis); no celular ele vira a segunda linha do cabeçalho. O estilo fica no fim do `home.css`. Página nova: copie o cabeçalho de `precos/index.html` e marque a aba com `aria-current="page"`.

- **Preços** (`public/app/precos/`): preço pedido por m² por vila, distância do mar e tamanho, o quadro "Conferir um preço" e os nossos anúncios frente ao mercado. Terreno só se compara com terreno do mesmo porte (até 1.000 m², de 1.000 a 5.000 m², acima de 5.000 m²).
- **Simulador** (`public/app/simulador/`): cinco casos (terreno para guardar, segunda casa, casa para Airbnb, bangalôs, pousada). A conta está em `calcula()` no `simulador.js`: caixa ano a ano, venda no fim do prazo, taxa interna de retorno e comparação com renda fixa. Nada vai para o servidor. Aceita `?c=caso&v=vila&p=preço&a=área` no endereço.
- **Top picks** (`home.js`, bloco "Top picks"): nota de 0 a 100 dos anúncios públicos; os 8 melhores a partir de 45 pontos. Liga pelos botões `#btTop` e `#btTopMapa` ou por `/app#top`. Os pesos estão no comentário do bloco.
- `mercado.js` e `mercado.css` são a base comum de Preços e Simulador.

**Dados** (`tools/raio-x/12_mercado.py`, lê a coleta de uma pasta de fora, `RAIOX_MERCADO`):

| Arquivo | O que tem | O que nunca tem |
|---|---|---|
| `dados/precos.json` | anúncios de terrenos e casas: tipo, vila, preço, área, R$/m², faixa de distância do mar | link, título, anunciante ou fonte de anúncio de terceiros (só os da Terra Ventos têm nome e link) |
| `dados/temporada.json` | medianas de diária do Airbnb por vila e número de quartos; ocupação dos calendários | anúncio individual, anfitrião |
| `dados/indices.json` | IPCA, FipeZap, IVG-R, INCC, Selic e CUB, com mês de referência e link | |

**Amostra mínima.** Com menos de 20 anúncios com preço e área (`MIN` no `mercado.js`), vila, faixa ou filtro não mostra mediana e a referência cai para a região. **Contexto.** `public/app/dados/contexto.json` traz turismo, aeroportos e investimentos por grupo de vilas, cada item com número, texto em português e inglês, fonte, data e link; é atualizado à mão e só entra número que esteja na fonte citada.

A coleta bruta (portais, sites de imobiliárias, Airbnb) **não entra no repositório**. Ela fica num pacote com data (`raio-x-coleta-AAAA-MM-DD.zip`) na pasta do projeto no Drive, junto com o plano das coletas e os programas que montam a base; o `LEIA.md` de dentro explica a ordem. As diárias do Airbnb e os índices têm data própria no `12_mercado.py` (`AIRBNB_EM`, `INDICES_LIDO`). Os índices são atualizados à mão no `12_mercado.py` a cada coleta. No site, a área de uma casa ora é do lote, ora construída: por isso as casas e os lançamentos da Terra Ventos não têm R$/m².

Teste: `RAIOX_PORTA=<senha> python3 tools/raio-x/teste_mercado.py` (a última linha precisa ser `[]`).

## Visual "Água clara" (dez/2026)

Tudo o que é aparência nova está em `public/app/tema.css`, que entra por último em todas as páginas do app. Os CSS antigos continuam valendo: o tema só redefine as variáveis (`--navy`, `--sand`, `--gold`...) e acrescenta `--agua` (azul-lagoa, a cor de agir), `--agua2` e `--borda`. Para mexer em cor, fonte, cabeçalho ou barra de ferramentas, mexa ali.

- Fontes: Hanken Grotesk para ler e para números; a fonte da marca (Alta) só no título da página e no veredito. Enquanto o arquivo da Alta não estiver no site, entra a Poiret One no lugar.
- Barra de ferramentas: é o mesmo `<nav class="abas">` do cabeçalho. Até 959 px vira barra fixa embaixo, com ícones postos por CSS.
- Celular: o mapa abre em cima (`--mapa-h`), a busca flutua sobre ele e o painel sobe como folha.
- Teste: `python3 tools/raio-x/teste_redesign.py` (sem senha). Os outros testes também rodam sem `RAIOX_PORTA`, como convidado de teste; com a senha conferem ainda a entrada da equipe.

## Segurança (dezembro de 2026)

O que protege e o que não protege. Ler antes de mexer em `api/`, em `vercel.json` ou na entrada do app.

- **Contas.** A sessão vale por aparelho: cada entrada cria uma sessão guardada na ficha (`u.sess`), e uma ficha sem a sessão listada é recusada. Cada conta vale em 2 aparelhos ao mesmo tempo (`RAIOX_APARELHOS` muda o número; administrador, 6). O terceiro aparelho desconecta o que estava parado há mais tempo, e a dona da conta recebe um e-mail a cada aparelho novo. "Sair" apaga a sessão no servidor. No painel de acessos aparecem os aparelhos, as entradas dos últimos 30 dias, um aviso quando o uso parece compartilhado e o botão "Desconectar aparelhos".
- **Tentativas.** Pedidos de código, entradas, senha da equipe e consultas pagas têm limite por endereço de rede e por dia; código errado 20 vezes no dia fecha a conta até o dia seguinte.
- **Exportação.** Salvar em PDF, imprimir e baixar o KML são liberados conta a conta no painel (`exporta`). A equipe sempre pode. Sem liberação o app explica como pedir.
- **Marca d'água.** Para quem entra com conta própria, o resultado leva o e-mail da conta e a data, na tela e no papel. Captura de tela não dá para impedir num site: a marca serve para saber de quem saiu.
- **Cabeçalhos.** `vercel.json` manda política de conteúdo (CSP) nas páginas do app, sem script embutido nem `eval`. **Domínio novo de mapa, fonte, imagem ou medição precisa entrar na política, senão o navegador recusa.** Os dados de `/app/dados` só respondem para o próprio site.
- **Formulário do site** (`api/brevo.js`): só aceita pedidos vindos do próprio site, com limite por dia, e não devolve a resposta do Brevo.
- **O que isto não é.** A entrada é conferida no navegador e as camadas e os preços de `/app/dados` são arquivos públicos, assim como este repositório. Quem domina o navegador copia o que vê. Para fechar de verdade, a análise e os dados precisam ir para o servidor, atrás da sessão.
- Teste: `python3 tools/raio-x/teste_seguranca.py` (sem senha): texto malicioso em todas as entradas, o app inteiro sob a política de conteúdo e as regras de sessão no servidor de teste.

## Ajuda e feedback (dezembro de 2026)

- `public/app/ajuda.js`, carregado nas quatro páginas do app. Completa a caixa "Como usar" com "Fale com a gente" (problema, sugestão, dúvida), põe "Ajuda e feedback" no menu e, depois de um Raio-X, pergunta se ajudou (uma vez a cada 14 dias por aparelho).
- Servidor: `api/conta.js`, ação `recado`. Grava em `fb/` no cofre e avisa os administradores por e-mail quando há texto. Vão a página (só o caminho, nunca o trecho depois de `#`, que leva a localização do terreno), o tamanho da tela e o navegador.
- Painel de acessos: bloco "Ajuda e feedback", com o placar de "Este Raio-X ajudou?" e o botão "Marcar como resolvido".
- Teste: está dentro do `teste_seguranca.py`.

## Medição de uso (Google Analytics 4)

- `public/medir.js`, carregado no site (`index.html`), no mapa público e nas páginas do app. **Ligado desde 28/12/2026** com a propriedade "terraventos.com" (conta info@). `ID` vazio desliga tudo. Só roda em terraventos.com; em endereço de teste ou de prévia, só com `?medir=1`.
- Só mede depois do aceite da pessoa (aviso próprio, escolha guardada no aparelho). Site, mapa e app ficam na mesma propriedade, separados por grupo de conteúdo.
- Manda só o caminho da página. Nunca o que vem depois de `#` ou `?`, nem e-mail, nome, telefone ou coordenada. Evento novo: `window.Medir('nome_do_evento')`, sem dado pessoal.
- Os domínios do Google já estão na política de conteúdo do `vercel.json`. Teste: dentro do `teste_seguranca.py`.

## Entrada com Google (dezembro de 2026)

- **No ar desde 28/12/2026.** ID de cliente criado na conta info@ (projeto "My First Project"), app publicado em produção no Google, com `/app/privacidade/` e `/app/termos/` informados na página de branding. `GOOGLE_ABERTO` em `conta.js` liga e desliga o botão. O texto a seguir descreve como ligar do zero.
- Pronta e **desligada até entrar o ID de cliente OAuth**. Para ligar: criar no Google Cloud (conta info@) um ID de cliente do tipo "Aplicativo da Web", com origem JavaScript autorizada `https://www.terraventos.com`, e pôr o mesmo valor em `ID_FIXO` (`api/_google.js`) e em `GOOGLE_ID` (`public/app/conta.js`). O ID é público; não há segredo de cliente.
- Como funciona: o botão do Google entrega ao navegador uma credencial assinada; `api/conta.js` (ação `google`) confere a assinatura com as chaves públicas do Google, o destinatário, a validade e se o e-mail é verificado. O Google só substitui o código por e-mail: aprovação, limite de aparelhos e aviso de aparelho novo continuam iguais.
- Sem cadastro, a pessoa cai no pedido de acesso com e-mail e nome preenchidos e entra sem código ao enviar. O código por e-mail continua como alternativa (o Google recusa navegadores embutidos, como o do Instagram).
- Os domínios do Google já estão na política de conteúdo do `vercel.json`. Teste: dentro do `teste_seguranca.py`, com um Google de mentira no `servidor_teste.mjs`. O botão real só dá para conferir com o ID de verdade.

## Melhores escolhas, tour e carregamento (dezembro de 2026)
- **Melhores escolhas** é o nome em português do que o código chama de top picks (`#btTop`, `#btTopMapa`, `/app#top`). O nome por idioma fica em `NOME_TOP` no `home.js`; o brilho e a dica (`#topDica`) ficam no fim do `tema.css`.
- **Tour de boas-vindas**: lista `PASSOS` no fim do `ajuda.js`. Cada passo aponta um elemento da tela; passo cujo elemento não está visível é pulado. Para testar: `/app/?tour=1`.
- **Carregamento**: toda página do app nasce com `<html class="trancado">`. O `cedo.js`, primeiro script do `<head>`, põe `porta-on` só para quem não tem sessão guardada. Sem `porta-on`, aparece o cabeçalho e um ícone girando; com `porta-on`, a tela de entrada inteira. Página nova do app precisa carregar o `cedo.js` no `<head>`.
- **Celular (abaixo de 960 px)**: sobre o mapa ficam só os botões de camadas e de tela cheia. Busca, praias e Melhores escolhas ficam na folha. Coisa nova que precise ficar sobre o mapa deve ir para a folha no celular; o `teste_redesign.py` falha se aparecer outro botão por cima do mapa.
- **Gráfico de preços**: só ponto com `tv` e endereço em `www.terraventos.com` abre ao clicar. Anúncio de terceiro nunca leva link.
