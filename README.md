# Consultor de Patrimônios

App web (PWA) para consultar o inventário e conferir, transferir e registrar bens patrimoniais lendo o
código de barras da etiqueta com a câmera do celular. **Demonstração** com
dados fictícios do “Órgão Exemplo” — tudo fica salvo só no aparelho
(IndexedDB) e funciona sem internet depois do primeiro acesso.

## O que ele faz

- **Tela de entrada**: “Bem-vindo ao Consultor de Patrimônios — deseja ler uma
  etiqueta ou fazer uma consulta?”, com os dois botões levando às abas certas
  e um resumo do inventário.
- **Consulta / inventário de teste**: 18 bens (7 cadeiras, 7 mesas — reta, em
  L e circular — e 4 caixas de resmas de papel), em cartões no mesmo estilo da
  aba Etiquetas, com busca (número, descrição, tipo ou sala) e filtro por
  grupo.
- **Almoxarifado** (aba nova; o passo a passo e as normas de referência estão
  em [`docs/PLANO-ALMOXARIFADO.md`](docs/PLANO-ALMOXARIFADO.md)):
  - **Estoque** de material de consumo com saldo, estoque mínimo, custo médio
    ponderado e **ficha de estoque** (cada entrada e saída com o saldo depois);
    bens permanentes guardados no almoxarifado.
  - **Despacho para servidor** de outro setor: escolhe o servidor, os
    materiais e/ou bens, e o app faz a **baixa automática** no estoque, passa
    os bens para a sala e a responsabilidade do servidor e gera a **guia de
    remessa** (com termo de responsabilidade) para imprimir. Antes de
    concluir, cada bem permanente é **conferido pela leitura da etiqueta**
    (câmera, foto ou, se ilegível, número digitado), e a guia registra como
    foi conferido. O servidor confirma o recebimento; uma guia em trânsito
    pode ser cancelada com estorno.
  - **Recebimento de novas levas**: fornecedor conhecido ou novo (CNPJ com
    validação dos dígitos), nota fiscal, empenho e itens (do catálogo, material
    novo ou bem permanente). Fica como **recebimento provisório** até alguém
    **atestar o recebimento definitivo** — só então entra no estoque e os bens
    ganham número de tombamento (com etiqueta pronta para imprimir). A entrega
    também pode ser recusada.
- **Fotos dos bens**: na ficha do bem, *Fotografar o bem* ou escolher *Da
  galeria*. A foto é reduzida (1600 px, ~100–300 KB) e guardada no aparelho
  com uma miniatura; a primeira vira a **foto principal** e passa a aparecer
  **no lugar do holograma** (dá para alternar), nos cartões da consulta, no
  despacho, na conferência e no leitor — para comparar estado, cor e
  descrição antes mesmo de ler o tombamento. Até 12 fotos por bem; tocar abre
  em tela cheia para trocar a principal ou excluir. Cada foto entra no
  histórico do bem.
- **Hologramas 3D** de cada tipo de bem (para os que ainda não têm foto) (Three.js + React Three Fiber, shaders
  próprios): ficam **acima** do conteúdo no celular e **ao lado** no desktop.
  Arraste para girar. Só são carregados quando aparecem, param de animar fora
  da tela e respeitam “reduzir movimento”; sem WebGL, mostram um ícone.
- **Leitura com vários decodificadores ao mesmo tempo.** A cada ~150 ms o app
  recorta a faixa da mira e roda, num Web Worker, sete decodificadores
  isolados (Code 39, Code 39 com dígito verificador, Code 128, ITF, EAN-13,
  Codabar e QR Code), mais o `BarcodeDetector` nativo quando o navegador tem.
  Junta as leituras por 800 ms depois da primeira e mostra **cada número
  lido**, com quais decodificadores o leram e se está no cadastro. O
  funcionário toca no que confere com o número impresso — sem precisar ler de
  novo.
- **Fotografar etiqueta** (decodifica a foto e a foto girada 90°), escolher
  uma imagem **da galeria** e **digitação manual**, sempre disponíveis. No
  celular, *Fotografar* abre a câmera e *Da galeria* as fotos salvas; no
  computador é um só botão, *Escolher imagem*.
- **Ficha do bem**: confirmar no local, transferir de sala, registrar avaria e,
  para número desconhecido, registrar bem sem cadastro.
- **Histórico** com filtro por número (com ou sem zeros à esquerda) e
  exportação CSV (abre direto no Excel; no celular, abre o compartilhamento).
- **Etiquetas de teste** (Code 39, Code 39 + dígito verificador, Code 128,
  ITF) para ler da tela do PC, imprimir ou **baixar como imagem PNG** (no
  celular, *Salvar imagem* abre o compartilhamento para guardar nas fotos) e
  usar na leitura pela galeria.
- Bip e vibração ao ler; lanterna quando o aparelho permite.

## Rodar no computador

Requer Node.js 20 ou mais novo.

```bash
npm install
npm run dev        # https://localhost:5173 (e o endereço da rede)
npm test           # testes (Vitest)
npm run build      # gera dist/
npm run preview    # serve dist/ em https, como no deploy
```

## Testar no celular (mesma rede Wi-Fi)

A câmera só abre em página segura (HTTPS), por isso o servidor de
desenvolvimento já sobe com HTTPS e aceita conexões da rede.

1. Rode `npm run dev`. O terminal mostra algo como
   `Network: https://192.168.0.15:5173/`.
2. No celular, abra **esse endereço `https://…`**.
3. O navegador vai avisar que o certificado não é confiável (é um certificado
   de desenvolvimento gerado na hora). Toque em **Avançado → Continuar** (Chrome)
   ou **Mostrar detalhes → visitar este site** (Safari).
4. Toque em **Ler etiqueta** → **Ler com a câmera** e permita o uso da câmera.

> Com o certificado de desenvolvimento o navegador não ativa o modo offline
> (service worker). Para testar instalação e uso sem internet, use a versão
> publicada no GitHub Pages.

Se o computador tiver firewall, libere a porta 5173. No Windows, na primeira
vez aparece a pergunta do firewall — permita em “redes privadas”.

## Roteiro para a demonstração em vídeo

0. Mostre a **tela de entrada** e toque em **Fazer uma consulta**: filtre por
   *Mesas*, toque na mesa em L e na circular para trocar o holograma (dá para
   girar arrastando) e abra a ficha de um bem.
0. **Almoxarifado**: *Despachar para servidor* → escolha a Ana Ribeiro, 12
   resmas de papel A4 e a cadeira guardada. Em *Conferência dos bens*, leia a
   etiqueta da cadeira (gere-a na aba Etiquetas) — ler outra etiqueta mostra
   que ela não faz parte do despacho. Com tudo conferido, *Despachar e dar
   baixa*. Mostre a guia (com a conferência registrada), *Confirmar recebimento* e a ficha de estoque do papel com a saída.
   Depois *Recebimentos* → leva da Móveis Exemplo → *Atestar recebimento
   definitivo* e veja os tombamentos 0015001… criados.
1. No **PC**, abra o app → aba **Etiquetas** → escolha um bem e o formato
   **Code 39 + dígito verificador** (a etiqueta aparece grande).
2. No **celular**, aba **Ler** → **Ler com a câmera** → aponte para a tela do PC.
3. O app mostra **dois números**: `0012345` (cadastrado) e `0012345F` (não
   cadastrado). É o ponto principal: os decodificadores discordam e quem decide
   é o funcionário, comparando com o número impresso. Toque em **Confere** no
   `0012345`.
4. Na ficha: **Transferir** para Almoxarifado, depois **Registrar avaria**.
5. Aba **Histórico** → filtre por `12345` → **Exportar CSV**.
6. Teste também **ITF** (o código leva um zero extra, `00012345`, e mesmo assim
   o app acha o bem `0012345`) e **digitar** um número inexistente para
   mostrar o “Registrar bem sem cadastro”.
7. **Fotos**: na ficha do bem 0012351, *Fotografar o bem* — a foto substitui o
   holograma e aparece na consulta e no despacho.
8. Para recomeçar: Histórico → **Redefinir demonstração** (apaga também as
   fotos).

Dicas: deixe o brilho da tela do PC alto, aproxime até o código ocupar a faixa
da mira e incline um pouco o celular para evitar o reflexo da tela.

## Publicar no GitHub Pages

O workflow `.github/workflows/deploy.yml` roda os testes e o build em todo
push e **publica** quando o push é no branch padrão (`main`).

Uma vez só, no GitHub:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. Junte o código no `main` (merge do pull request ou push direto).
3. Acompanhe em **Actions**. Ao terminar, o endereço aparece no job “deploy”:
   `https://<usuário>.github.io/<repositório>/`.

O caminho base (`/<repositório>/`) é definido pelo workflow via `BASE_PATH`.
O GitHub Pages já serve com HTTPS, então a câmera funciona direto no celular,
e dá para **instalar** o app (Chrome: menu ⋮ → *Instalar app*; Safari:
Compartilhar → *Adicionar à Tela de Início*). Depois do primeiro acesso ele
abre e lê etiquetas sem internet.

### Alternativa: Netlify

O `netlify.toml` já está configurado. Em app.netlify.com: *Add new site →
Import an existing project* → escolha o repositório → *Deploy*. Ou arraste a
pasta `dist/` (depois de `npm run build`) em *Sites → Deploy manually*.

## Estrutura

```
src/
  scanner/
    decoders.ts       os 7 decodificadores; decodifica um quadro (puro, testado)
    zxingPatches.ts   correções de 2 bugs do @zxing/library (ver abaixo)
    decode.worker.ts  Web Worker: ZXing + BarcodeDetector
    client.ts         fala com o worker; descarta quadros enquanto ele está ocupado
    native.ts         BarcodeDetector (no worker ou na página)
    frame.ts          converte a mira da tela para pixels do vídeo
    candidates.ts     agrupa leituras e controla a janela de 800 ms
    useScanner.ts     câmera, loop, foto, lanterna
    feedback.ts       bip e vibração
  data/
    db.ts             IndexedDB (Dexie): bens e movimentações, ações
    seed.ts           18 bens fictícios (cadeiras, mesas, resmas) e salas
    tipos.ts          tipos de bem e grupos
    inventario.ts     busca e filtro da Consulta
    lookup.ts         normalização do número (zeros à esquerda) e busca
    filtro.ts, csv.ts filtro do histórico e exportação
  almox/
    estoque.ts        custo médio, entrada, saída, situação, numeração
    conferencia.ts    confere o tombamento lido contra os bens do despacho
    cnpj.ts, dinheiro.ts
    servico.ts        despachar, confirmar, cancelar, registrar entrada,
                      atestar, recusar (transações do IndexedDB)
    seedAlmox.ts      catálogo, fornecedores, servidores e documentos de exemplo
  fotos/
    fotos.ts          adicionar, trocar a principal e excluir (com histórico)
    imagem.ts         redução da foto e miniatura
    componentes.tsx   miniatura, palco (foto ou holograma), galeria e visor
  holograma/
    modelos.ts        cada tipo de bem montado com caixas e cilindros
    Holograma3D.tsx   cena 3D (shaders de holograma, projetor, partículas)
    Holograma.tsx     palco com HUD, carregamento sob demanda e fallback
  screens/            Início, Ler, Consulta, Bem, Histórico, Etiquetas
  screens/almox/      Almoxarifado, Material, Despachar, Guia, Receber, Entrada
  components/         plaqueta do candidato, etiqueta, cartão, ícones…
  router.ts           rotas por hash (#/ler, #/consulta, #/almox, #/guia/GR-…)
                      com View Transitions
```

## Por que o `index.html` original não funcionava

1. **Sem HTTPS** (aberto por `http://IP` ou `file://`): o navegador não expõe a
   câmera nem o `BarcodeDetector` fora de contexto seguro.
2. **Dentro de um iframe** (artefato): sem permissão de câmera, e CDN e
   `localStorage` podem ser bloqueados.
3. **Bibliotecas por CDN**: sem internet o leitor não carrega.
4. **Tudo na thread principal**, imagem inteira, 7 decodificadores com
   TRY_HARDER: o vídeo engasga e poucos quadros são lidos.
5. **Dois bugs do `@zxing/library`** (descobertos ao testar com imagem de
   câmera, corrigidos em `src/scanner/zxingPatches.ts`):
   - **ITF**: a checagem da zona de silêncio usa uma largura fracionária e
     rejeita quase toda leitura real.
   - **Code 128**: a busca do padrão de início encolhe o vetor de contadores e
     só acha o código se não houver nada escuro antes dele na linha (mesa,
     borda, sombra).
6. **Limiar único por linha**: com a etiqueta sobre fundo escuro, o ZXing
   binariza mal as barras. O app tenta de novo com a binarização local
   (`decoders.ts`).

Os testes cobrem esses casos com imagens sintéticas de câmera (módulos de
largura fracionária, fundo escuro, desfoque). Limite conhecido: ITF com barra
fina de ~2 px **e** foco ruim — aproxime o celular.

## Tecnologias

Vite + React 19 + TypeScript, `@zxing/library` em Web Worker, Dexie
(IndexedDB) com `useLiveQuery`, `vite-plugin-pwa`, Three.js com
`@react-three/fiber`, Motion (animações), Sonner (avisos), Lucide (ícones),
fontes Geist; CSS com cores `oklch`, `color-mix`, modo escuro automático e
View Transitions API, processado pelo Lightning CSS.

## Testes

`npm test` roda: agrupamento de candidatos e janela de leitura; busca e
normalização (zeros à esquerda, zero extra do ITF, letras); decodificação de
cada formato, foto girada e condições de câmera; etiquetas geradas (toda
etiqueta de teste é lida e leva ao bem certo); banco local (ações e
redefinição e migração do banco); CSV; filtro do histórico e do inventário;
modelos 3D; rotas; recorte da mira; almoxarifado (custo médio, CNPJ,
despacho atômico sem efeito parcial, conferência obrigatória dos bens por
leitura da etiqueta, estorno, recebimento provisório e
definitivo, tombamentos, migração do banco v2 → v3); fotos dos bens (foto
principal, troca, exclusão, limite, redução sem distorcer).
