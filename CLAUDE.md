# Site da Terra Ventos: regras para trabalhar em paralelo

Bernardo e Leo editam este repositório ao mesmo tempo, cada um com o seu Claude. O GitHub é a única versão que vale. Conversas não são compartilhadas entre as contas: o que não estiver aqui, o outro não sabe.

**Este repositório é público.** Nunca grave aqui chaves, senhas, CPFs, contratos, preços de negociação ou nomes de clientes.

Os dados internos do mapa (terrenos em análise e anúncios ocultos) **não entram no repositório, nem cifrados**: o `tools/raio-x/7_mapa.py` grava a lista cifrada numa pasta de fora (`RAIOX_SAIDA`) e ela vai para as variáveis `RAIOX_INTERNO` e `RAIOX_INTERNO_V` do projeto no Vercel. O `public/app/dados/privado.bin` é vazio e só confere a senha. A senha da equipe nunca vai para arquivo nenhum, nem para teste: passe por variável de ambiente (`RAIOX_PORTA`). O `terrenos.json` em claro fica no Drive.

## Antes de editar
1. `git pull --rebase origin main`
2. Veja o que mudou: `git log -10 --stat` e, para o Raio-X, `tools/raio-x/DIARIO.md`.
3. Se o outro mexeu há pouco nos mesmos arquivos, avise a pessoa antes de continuar.

## Ao terminar
1. Rode os testes da parte que mudou.
2. Faça commits pequenos, um assunto por vez, com mensagem em português que explique o resultado.
3. Raio-X: acrescente uma linha no topo de `tools/raio-x/DIARIO.md`.
4. `git pull --rebase origin main` de novo e só então `git push origin HEAD:main`.
5. O push na `main` publica sozinho no Vercel em 1 a 2 minutos. Confira a página no ar.

## Proibido
- `git push --force` na `main`.
- Resolver conflito apagando o trabalho do outro. Se as duas mudanças não couberem juntas, pare e pergunte.
- Reescrever um arquivo inteiro para mudar um trecho: isso gera conflito e pode desfazer o que o outro fez.

Trabalho grande, de mais de um dia: use uma branch (`leo/assunto` ou `bernardo/assunto`) e junte na `main` quando estiver pronto.

## Onde está cada coisa
- Site principal: `src/` (Vite + React), publicado com `npm run build`.
- Raio-X do terreno e consulta por município: `public/app/`, sem build. Leia `tools/raio-x/README.md` antes de mexer.
- Funções do servidor: `api/`.
- Contas de convidado do Raio-X (entrada por código, aprovação, convite, plano): `public/app/conta.js`, `api/conta.js`, painel em `public/app/admin/`. Os cadastros ficam no Supabase Storage, nunca no repositório.
