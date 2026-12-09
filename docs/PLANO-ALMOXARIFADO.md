# Plano — Almoxarifado: estoque, despacho e recebimento

Demonstração com dados fictícios (“Órgão Exemplo”). Nenhuma instituição real é
citada no app.

## 1. Como funciona na administração pública (modelo de referência)

Resumo do que as normas e os manuais de almoxarifado públicos descrevem, e que
o app simula:

| Etapa | Referência | No app |
| --- | --- | --- |
| **Recebimento provisório**: a mercadoria chega com a nota fiscal; confere-se o básico (quantidade, embalagem). Receber não é aceitar. | Lei 14.133/2021, art. 140, II, “a”; IN SEDAP 205/1988, item 3 | Entrada fica **“Aguardando conferência”** — ainda não entra no estoque. |
| **Recebimento definitivo**: servidor ou comissão atesta que o material confere com o empenho/contrato. Só então o material é incorporado. | Lei 14.133/2021, art. 140, II, “b”; IN 205, item 3.2 (aceitação) | Botão **“Atestar recebimento definitivo”**: soma ao estoque, recalcula o custo médio e **gera os tombamentos** dos bens permanentes. Pode **recusar** a entrega. |
| **Registro da entrada** sempre no almoxarifado, mesmo se a entrega for em outro local; origem por compra, doação ou transferência. | IN 205, item 3.1 | Toda entrada tem fornecedor, nota fiscal e empenho. |
| **Valor do estoque** pelo **preço médio ponderado** das compras. | Lei 4.320/1964, art. 106, III | Custo médio recalculado a cada entrada; a saída sai pelo custo médio. |
| **Requisição / distribuição**: o setor pede, o almoxarifado separa e entrega mediante documento assinado; a saída dá baixa no estoque. | IN 205, item 5; manuais de requisição (SIADS/SIPAC) | **Despacho** para um servidor de outro setor: baixa automática, **Guia de remessa** numerada, histórico. |
| **Bem permanente** entregue a servidor: muda a carga patrimonial, com **Termo de responsabilidade**. | IN 205, item 7.11; procedimentos de almoxarifado | Bens tombados no despacho mudam de sala e de responsável; a guia traz o termo. |
| **Ficha de estoque** (entradas, saídas, saldo) e **estoque mínimo** para ressuprimento. | IN 205, itens 4 e 6 | Ficha do material com o histórico e o saldo após cada movimento; alerta de **abaixo do mínimo**. |
| Estorno: material devolvido ou entrega não concluída volta ao estoque. | Prática dos sistemas (SIADS/SIPAC) | **Cancelar despacho** enquanto “Em trânsito” devolve o saldo (movimento de estorno). |

Material de **consumo** (papel, toner, canetas) é controlado por **quantidade**
e some do estoque na saída. Material **permanente** (cadeiras, mesas) recebe
**número de tombamento** e continua sendo acompanhado depois da entrega.

## 2. Funcionalidades

### 2.1 Aba Almoxarifado (`#/almox`)
- Indicadores: itens no catálogo, **valor em estoque** (R$), itens **abaixo do
  mínimo**, despachos **em trânsito**, recebimentos **aguardando conferência**.
- Ações principais: **Despachar para servidor** e **Receber nova leva**.
- Abas internas: **Estoque** · **Despachos** · **Recebimentos** · **Fornecedores**.
- Estoque: cartões com saldo, barra em relação ao mínimo, custo médio e
  situação (ok / abaixo do mínimo / zerado), busca; e os **bens permanentes
  guardados no almoxarifado**.
- Ficha do material (`#/material/MAT-0001`): holograma, saldo, custo médio,
  histórico de movimentos (ficha de estoque) e “Despachar este material”.

### 2.2 Serviço de despacho (`#/despachar`)
1. **Destinatário**: busca de servidor por nome, matrícula ou setor; mostra
   setor e sala. Dá para cadastrar um servidor novo na hora.
2. **Itens**: materiais de consumo (quantidade limitada ao saldo) e/ou bens
   permanentes que estão no almoxarifado.
3. **Conferência dos bens** (só quando há bem permanente): antes de concluir,
   lê-se a etiqueta de tombamento de cada bem (câmera ou foto) para confirmar
   que é ele mesmo que está saindo. O app diz se o número lido **confere**, se
   **já foi conferido**, se é de um bem **fora do despacho** (se estiver
   guardado, dá para incluí-lo) ou se **não está cadastrado**. Etiqueta
   ilegível: digita-se o número, e a guia registra que foi digitado.
   O botão de despachar só libera com todos conferidos, e o serviço recusa
   o despacho sem conferência válida (o número lido tem de bater com o bem).
4. **Despachar e dar baixa** — numa única transação do banco:
   - subtrai o saldo, grava o movimento de saída (custo médio, saldo após);
   - bens permanentes passam para a sala e a responsabilidade do servidor
     (movimentação “Despacho” no histórico do bem);
   - gera a **Guia de remessa** `GR-AAAA-NNNN`.
5. Guia (`#/guia/GR-…`): documento para imprimir com itens, valores, como
   cada bem foi conferido (leitura, foto ou número digitado, com a hora), termo de
   responsabilidade (quando há bem permanente) e linhas de assinatura.
   Ações: **Confirmar recebimento** (servidor atesta) e **Cancelar e estornar**.

### 2.3 Recebimento de novas levas (`#/receber`)
1. **Fornecedor**: CNPJ com máscara e **validação dos dígitos**. Se já é
   conhecido, preenche sozinho; se é novo, pede razão social e contato e
   cadastra junto com a entrada.
2. **Documento**: nota fiscal, empenho, data.
3. **Itens**: material do catálogo, **material novo** (entra no catálogo) ou
   **bem permanente** (quantidade gera N tombamentos), com valor unitário.
4. **Registrar recebimento provisório** → entrada `ENT-AAAA-NNNN` aguardando.
5. Entrada (`#/entrada/ENT-…`): **Atestar recebimento definitivo** ou
   **Recusar**. Ao atestar, mostra os tombamentos criados com link para
   imprimir as etiquetas.

### 2.4 Integração com o que já existe
- Bens criados pela entrada aparecem na Consulta, no Leitor e nas Etiquetas.
- Histórico do bem ganha as ações “Incorporação”, “Despacho” e “Devolução”.
- Tela inicial: terceiro atalho “Almoxarifado” e alerta de estoque baixo.
- Holograma em tom **vinho/rosé** luminoso, combinando com a identidade.

## 3. Dados (IndexedDB, versão 3 do banco)

| Tabela | Chave | Conteúdo |
| --- | --- | --- |
| `materiais` | `codigo` (MAT-0001) | nome, unidade, tipo (holograma), estoque mínimo, saldo, custo médio (centavos), localização |
| `fornecedores` | `cnpj` (só dígitos) | razão social, contato, telefone, e-mail, cliente desde |
| `servidores` | `matricula` | nome, setor, sala |
| `entradas` | `id` (ENT-…) | fornecedor, NF, empenho, itens, status (aguardando / definitivo / recusado), datas, tombamentos gerados |
| `despachos` | `id` (GR-…) | servidor, setor, sala, itens, status (em trânsito / recebido / cancelado), datas |
| `movEstoque` | `++id` | material, tipo (implantação / entrada / saída / estorno), quantidade, valor, saldo e custo médio após, documento, contraparte |

A migração v2 → v3 mantém bens e histórico e cria as tabelas novas com o
catálogo, fornecedores, servidores e alguns documentos de exemplo coerentes
com os saldos (gerados pelas mesmas funções de cálculo do app).

## 4. Organização do código

```
src/almox/
  estoque.ts      cálculo puro: custo médio, entrada, saída, situação, numeração
  conferencia.ts  avalia o número lido contra os bens do despacho
  cnpj.ts         validação e máscara de CNPJ
  dinheiro.ts     centavos ↔ R$
  servico.ts      despachar, confirmar, cancelar/estornar, registrar entrada,
                  atestar, recusar (transações Dexie)
  seedAlmox.ts    catálogo, fornecedores, servidores e documentos de exemplo
src/screens/almox/
  TelaAlmox.tsx, TelaMaterial.tsx, TelaDespachar.tsx, TelaGuia.tsx,
  TelaReceber.tsx, TelaEntrada.tsx, ConferenciaBens.tsx (leitor da conferência)
```

## 5. Testes
- Custo médio ponderado, saída com saldo insuficiente, situação do estoque,
  numeração anual dos documentos, geração de tombamentos.
- CNPJ: dígitos verificadores, máscara, sequências repetidas.
- Serviço (fake-indexeddb): despacho atômico (saldo, movimento, bem, histórico),
  falha sem efeito parcial, estorno, recebimento provisório não altera
  estoque, atesto definitivo soma e cria bens, fornecedor novo é cadastrado.
- Migração v2 → v3 preserva bens e histórico; seed coerente (saldo = soma da
  ficha de estoque).
- Conferência: número lido confere, repetido, fora do despacho, desconhecido;
  despacho sem conferência ou com número trocado é recusado sem efeito parcial.
- Rotas novas.
- Fluxo no navegador (Playwright): despachar, imprimir guia, confirmar,
  receber nova leva com fornecedor novo, atestar, ver tombamentos.

## 6. Etapas
1. Lógica pura + testes (estoque, CNPJ, dinheiro).
2. Banco v3, seed e serviço + testes.
3. Rotas e navegação (aba Almoxarifado).
4. Telas: Almoxarifado/estoque, ficha do material.
5. Despacho + guia.
6. Recebimento + fornecedores + atesto.
7. Integração (início, histórico, holograma vinho, novos modelos 3D).
8. Verificação no navegador, README, commit e publicação.
