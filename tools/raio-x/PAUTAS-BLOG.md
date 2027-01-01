# Pautas de dados para o agente do blog

O Raio-X junta dados que rendem artigo: lei que mudou, turismo, aeroporto, investimento anunciado, preço pedido por vila. Este arquivo diz onde o agente do blog lê esses dados e como usar. Tudo abaixo é público e não pede senha.

## Onde ler

| O que é | Endereço | De quanto em quanto muda |
|---|---|---|
| Páginas oficiais que mudaram (leis municipais, SPU, Ibama, ANEEL, unidades de conservação) | `https://www.terraventos.com/api/vigia?a=pautas` | dias 1 e 15 |
| Turismo, aeroportos, hotéis e investimentos, com fonte, data e link | `https://www.terraventos.com/app/dados/contexto.json` | à mão, quando há número novo |
| Anúncios de terrenos e casas (preço pedido) | `https://www.terraventos.com/app/dados/precos.json` | a cada 3 dias |
| Diárias do Airbnb por vila e número de quartos | `https://www.terraventos.com/app/dados/temporada.json` | quando há coleta nova |
| IPCA, FipeZap, INCC, Selic, CUB | `https://www.terraventos.com/app/dados/indices.json` | a cada coleta |
| Euro e dólar em reais, mês a mês, desde 2017 | `https://www.terraventos.com/app/dados/cambio.json` | quando o relatório é gerado |

## Como ler cada um

- **`vigia?a=pautas`** devolve `mudancas`: `fonte`, `url`, `mudou_em`, `revisada` e `texto_novo` (até oito linhas que entraram na página). É **pista, não fato**: abra a `url`, leia o texto oficial e só então escreva. Com `revisada: false`, a equipe ainda não conferiu; trate com mais cuidado ainda. Lista vazia quer dizer que nada mudou.
- **`contexto.json`** tem `grupos` (Ceará e grupos de vilas), cada um com `itens`: `n` (o número), `pt`/`en` (a frase), `f` (fonte), `d` (data) e `u` (link). Cite sempre a fonte e a data do item. Valor de investimento é o anunciado pela empresa, não dinheiro já aplicado.
- **`precos.json`**: `vilas` é a lista de nomes; cada linha de `mercado` é `[tipo, índice da vila, preço, área em m², R$/m², índice da faixa de distância]`, com tipo `0` para terreno e `1` para casa. `tv` são os anúncios da própria Terra Ventos, com nome e link. `coletado` é a data da coleta.

## Regras que valem para todo artigo

1. **Preço é preço pedido em anúncio**, nunca preço de venda. Diga a data da coleta.
2. **Mediana só com 20 anúncios ou mais** com preço e área (mesma regra do app). Vila com menos não ganha número: diga que a amostra é pequena.
3. **Lei e zoneamento:** descreva o que a página oficial diz, com o link. Não conclua que um terreno pode ou não pode ser construído. Inclua que a conferência de um imóvel é feita com advogado.
4. **Nada de previsão nem promessa** de valorização, rentabilidade ou prazo. É dado e contexto.
5. **Anúncio de terceiro não tem nome**: sem anunciante, sem link, sem título. Só os imóveis da Terra Ventos são citados.
6. **Cada número leva fonte e data.** Sem fonte, fica de fora.
7. A Terra Ventos é uma imobiliária. Não use a palavra "curadoria".
8. **Não repita pauta:** antes de escrever sobre uma mudança ou um número, confira se o blog já publicou sobre ele.

## Linha para colocar no pedido do agente do blog

> Antes de escolher a pauta, leia https://raw.githubusercontent.com/terraventos-codes/terraventos-2026site/main/tools/raio-x/PAUTAS-BLOG.md e use os dados de lá, seguindo as regras do arquivo.
