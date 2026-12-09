/**
 * Serviço do almoxarifado: cada operação é uma transação do IndexedDB.
 * Se qualquer passo falha (ex.: saldo insuficiente), nada é gravado.
 */
import { mov, type BancoPatrimonio } from '../data/db';
import { chaveTombamento } from '../data/lookup';
import { SALA_ALMOX } from '../data/seed';
import type { Bem, Despacho, Entrada, Fornecedor, ItemDespacho, ItemEntrada, Material, MovEstoque, Servidor, Tipo } from '../data/types';
import { soDigitos, validarCnpj } from './cnpj';
import { entrar, proximoCodigoMaterial, proximoNumero, proximosTombamentos, sair } from './estoque';
import { OPERADOR } from './seedAlmox';
import { conferenciaValida, type Conferencia } from './conferencia';

const tabelasAlmox = (b: BancoPatrimonio) => [b.materiais, b.movEstoque, b.despachos, b.entradas, b.fornecedores, b.servidores, b.bens, b.movimentacoes];

function linhaEstoque(mat: Material, tipo: MovEstoque['tipo'], quantidade: number, valorUnitario: number, quando: number, documento: string, contraparte: string): MovEstoque {
  return {
    quando,
    codigo: mat.codigo,
    nome: mat.nome,
    tipo,
    quantidade,
    valorUnitario,
    saldoApos: mat.saldo,
    custoMedioApos: mat.custoMedio,
    documento,
    contraparte,
  };
}

/* ---------------- Servidores ---------------- */

export async function salvarServidor(banco: BancoPatrimonio, s: Servidor): Promise<Servidor> {
  const limpo: Servidor = { matricula: s.matricula.trim(), nome: s.nome.trim(), setor: s.setor.trim(), sala: s.sala.trim() };
  if (!/^\d{3,10}$/.test(limpo.matricula)) throw new Error('Matrícula deve ter só números (3 a 10 dígitos).');
  if (limpo.nome.length < 3) throw new Error('Informe o nome do servidor.');
  if (!limpo.setor || !limpo.sala) throw new Error('Informe o setor.');
  await banco.servidores.put(limpo);
  return limpo;
}

/* ---------------- Despacho ---------------- */

export interface PedidoDespacho {
  servidor: Servidor;
  consumo: { codigo: string; quantidade: number }[];
  /** Números de tombamento de bens guardados no almoxarifado. */
  bens: string[];
  /** Conferência de cada bem (etiqueta lida ou número digitado). Obrigatória. */
  conferencias?: Readonly<Record<string, Conferencia | undefined>>;
  observacao?: string;
  quando?: number;
}

/**
 * Despacha materiais e bens para um servidor: dá baixa no estoque, passa os
 * bens permanentes para a sala e a responsabilidade do servidor e gera a
 * guia de remessa. Tudo ou nada.
 */
export async function despachar(banco: BancoPatrimonio, pedido: PedidoDespacho): Promise<Despacho> {
  const quando = pedido.quando ?? Date.now();
  // Junta linhas repetidas do mesmo material
  const qtd = new Map<string, number>();
  for (const { codigo, quantidade } of pedido.consumo) qtd.set(codigo, (qtd.get(codigo) ?? 0) + quantidade);
  const bens = [...new Set(pedido.bens)];
  if (!qtd.size && !bens.length) throw new Error('Inclua ao menos um item no despacho.');
  const semConferencia = bens.filter((n) => !conferenciaValida(n, pedido.conferencias?.[n]));
  if (semConferencia.length)
    throw new Error(`Confira a etiqueta antes de despachar: ${semConferencia.join(', ')} ainda não ${semConferencia.length === 1 ? 'foi conferido' : 'foram conferidos'}.`);
  const s = pedido.servidor;

  return banco.transaction('rw', tabelasAlmox(banco), async () => {
    const servidor = await banco.servidores.get(s.matricula);
    if (!servidor) throw new Error('Servidor não cadastrado.');
    const id = proximoNumero('GR', new Date(quando).getFullYear(), await banco.despachos.toCollection().primaryKeys());
    const contraparte = `${servidor.nome} · ${servidor.setor}`;
    const itens: ItemDespacho[] = [];

    for (const [codigo, quantidade] of qtd) {
      const mat = await banco.materiais.get(codigo);
      if (!mat) throw new Error(`Material ${codigo} não existe.`);
      let novo;
      try {
        novo = sair(mat, quantidade);
      } catch (e) {
        throw new Error(`${mat.nome}: ${(e as Error).message}`);
      }
      const atualizado = { ...mat, ...novo };
      await banco.materiais.put(atualizado);
      await banco.movEstoque.add(linhaEstoque(atualizado, 'Saída', quantidade, mat.custoMedio, quando, id, contraparte));
      itens.push({ kind: 'consumo', codigo, nome: mat.nome, unidade: mat.unidade, quantidade, custoMedio: mat.custoMedio });
    }

    for (const numero of bens) {
      const bem = await banco.bens.get(numero);
      if (!bem) throw new Error(`Bem ${numero} não encontrado.`);
      if (bem.sala !== SALA_ALMOX) throw new Error(`O bem ${numero} não está no almoxarifado (está em ${bem.sala}).`);
      const m = { ...mov(bem, 'Despacho', servidor.sala, `${id} · ${servidor.nome} (mat. ${servidor.matricula})`), quando };
      await banco.bens.update(numero, { sala: servidor.sala, responsavel: servidor.nome });
      await banco.movimentacoes.add(m);
      const c = pedido.conferencias![numero]!;
      itens.push({ kind: 'permanente', numero, descricao: bem.descricao, tipo: bem.tipo, conferido: { quando: c.quando, via: c.via, lido: c.lido } });
    }

    const despacho: Despacho = {
      id,
      quando,
      servidor: { ...servidor },
      itens,
      status: 'transito',
      despachadoPor: OPERADOR,
      ...(pedido.observacao?.trim() ? { observacao: pedido.observacao.trim() } : {}),
    };
    await banco.despachos.add(despacho);
    return despacho;
  });
}

/** O servidor atesta que recebeu os itens da guia. */
export async function confirmarRecebimento(banco: BancoPatrimonio, id: string, quando = Date.now()): Promise<Despacho> {
  return banco.transaction('rw', banco.despachos, async () => {
    const d = await banco.despachos.get(id);
    if (!d) throw new Error('Guia não encontrada.');
    if (d.status !== 'transito') throw new Error('Esta guia não está em trânsito.');
    const novo = { ...d, status: 'recebido' as const, recebidoEm: quando };
    await banco.despachos.put(novo);
    return novo;
  });
}

/** Cancela uma guia em trânsito: devolve o saldo (estorno) e os bens ao almoxarifado. */
export async function cancelarDespacho(banco: BancoPatrimonio, id: string, motivo: string, quando = Date.now()): Promise<Despacho> {
  return banco.transaction('rw', tabelasAlmox(banco), async () => {
    const d = await banco.despachos.get(id);
    if (!d) throw new Error('Guia não encontrada.');
    if (d.status !== 'transito') throw new Error('Só dá para cancelar uma guia em trânsito.');
    for (const it of d.itens) {
      if (it.kind === 'consumo') {
        const mat = await banco.materiais.get(it.codigo);
        if (!mat) continue;
        const atualizado = { ...mat, ...entrar(mat, it.quantidade, it.custoMedio) };
        await banco.materiais.put(atualizado);
        await banco.movEstoque.add(linhaEstoque(atualizado, 'Estorno', it.quantidade, it.custoMedio, quando, `${id} (cancelada)`, `${d.servidor.nome} · ${d.servidor.setor}`));
      } else {
        const bem = await banco.bens.get(it.numero);
        if (!bem) continue;
        await banco.bens.update(it.numero, { sala: SALA_ALMOX, responsavel: 'Almoxarifado' });
        await banco.movimentacoes.add({ ...mov(bem, 'Devolução', SALA_ALMOX, `${id} cancelada${motivo.trim() ? ' · ' + motivo.trim() : ''}`), quando });
      }
    }
    const novo: Despacho = { ...d, status: 'cancelado', canceladoEm: quando, ...(motivo.trim() ? { motivoCancelamento: motivo.trim() } : {}) };
    await banco.despachos.put(novo);
    return novo;
  });
}

/* ---------------- Recebimento ---------------- */

export type LinhaEntrada =
  | { kind: 'consumo'; codigo: string; quantidade: number; valorUnitario: number }
  | {
      kind: 'novo';
      nome: string;
      unidade: string;
      tipo: Tipo;
      estoqueMinimo: number;
      quantidade: number;
      valorUnitario: number;
    }
  | { kind: 'permanente'; descricao: string; tipo: Tipo; quantidade: number; valorUnitario: number };

export interface PedidoEntrada {
  fornecedor: Omit<Fornecedor, 'desde'>;
  notaFiscal: string;
  empenho: string;
  itens: LinhaEntrada[];
  observacao?: string;
  quando?: number;
}

function validarLinha(l: LinhaEntrada) {
  if (!Number.isInteger(l.quantidade) || l.quantidade <= 0) throw new Error('Quantidade inválida em um dos itens.');
  if (!Number.isFinite(l.valorUnitario) || l.valorUnitario < 0) throw new Error('Valor unitário inválido em um dos itens.');
  if (l.kind === 'novo' && (!l.nome.trim() || !l.unidade.trim())) throw new Error('Material novo sem nome ou unidade.');
  if (l.kind === 'permanente' && !l.descricao.trim()) throw new Error('Bem permanente sem descrição.');
}

/**
 * Recebimento provisório: registra a leva (nota fiscal, empenho, itens) e o
 * fornecedor, se for novo. O estoque só muda no recebimento definitivo.
 * Material novo entra no catálogo já agora, com saldo zero.
 */
export async function registrarEntrada(banco: BancoPatrimonio, pedido: PedidoEntrada): Promise<Entrada> {
  const quando = pedido.quando ?? Date.now();
  const cnpj = soDigitos(pedido.fornecedor.cnpj);
  if (!validarCnpj(cnpj)) throw new Error('CNPJ inválido.');
  if (!pedido.fornecedor.razaoSocial.trim()) throw new Error('Informe a razão social do fornecedor.');
  if (!pedido.notaFiscal.trim()) throw new Error('Informe o número da nota fiscal.');
  if (!pedido.itens.length) throw new Error('Inclua ao menos um item.');
  pedido.itens.forEach(validarLinha);

  return banco.transaction('rw', tabelasAlmox(banco), async () => {
    const existente = await banco.fornecedores.get(cnpj);
    const f = pedido.fornecedor;
    const fornecedor: Fornecedor = existente ?? {
      cnpj,
      razaoSocial: f.razaoSocial.trim(),
      ...(f.contato?.trim() ? { contato: f.contato.trim() } : {}),
      ...(f.telefone?.trim() ? { telefone: f.telefone.trim() } : {}),
      ...(f.email?.trim() ? { email: f.email.trim() } : {}),
      desde: quando,
    };
    if (!existente) await banco.fornecedores.add(fornecedor);

    const itens: ItemEntrada[] = [];
    for (const l of pedido.itens) {
      if (l.kind === 'consumo') {
        const mat = await banco.materiais.get(l.codigo);
        if (!mat) throw new Error(`Material ${l.codigo} não existe.`);
        itens.push({ kind: 'consumo', codigo: mat.codigo, nome: mat.nome, unidade: mat.unidade, quantidade: l.quantidade, valorUnitario: l.valorUnitario });
      } else if (l.kind === 'novo') {
        const codigo = proximoCodigoMaterial(await banco.materiais.toCollection().primaryKeys());
        const mat: Material = {
          codigo,
          nome: l.nome.trim(),
          unidade: l.unidade.trim(),
          tipo: l.tipo,
          estoqueMinimo: Math.max(0, Math.floor(l.estoqueMinimo) || 0),
          saldo: 0,
          custoMedio: 0,
          localizacao: 'A definir',
        };
        await banco.materiais.add(mat);
        itens.push({ kind: 'consumo', codigo, nome: mat.nome, unidade: mat.unidade, quantidade: l.quantidade, valorUnitario: l.valorUnitario });
      } else {
        itens.push({ kind: 'permanente', descricao: l.descricao.trim(), tipo: l.tipo, quantidade: l.quantidade, valorUnitario: l.valorUnitario });
      }
    }

    const entrada: Entrada = {
      id: proximoNumero('ENT', new Date(quando).getFullYear(), await banco.entradas.toCollection().primaryKeys()),
      criadaEm: quando,
      fornecedorCnpj: cnpj,
      fornecedorNome: fornecedor.razaoSocial,
      notaFiscal: pedido.notaFiscal.trim(),
      empenho: pedido.empenho.trim(),
      itens,
      status: 'aguardando',
      recebidoPor: OPERADOR,
      ...(pedido.observacao?.trim() ? { observacao: pedido.observacao.trim() } : {}),
    };
    await banco.entradas.add(entrada);
    return entrada;
  });
}

/**
 * Recebimento definitivo: atesta que a leva confere. Soma ao estoque
 * (recalculando o custo médio) e incorpora os bens permanentes, gerando os
 * números de tombamento.
 */
export async function atestarEntrada(banco: BancoPatrimonio, id: string, por = 'Comissão de recebimento', quando = Date.now()): Promise<Entrada> {
  return banco.transaction('rw', tabelasAlmox(banco), async () => {
    const e = await banco.entradas.get(id);
    if (!e) throw new Error('Entrada não encontrada.');
    if (e.status !== 'aguardando') throw new Error('Esta entrada já foi concluída.');
    const documento = `${e.id} · NF ${e.notaFiscal}`;
    const usados = await banco.bens.toCollection().primaryKeys();
    const itens: ItemEntrada[] = [];
    for (const it of e.itens) {
      if (it.kind === 'consumo') {
        const mat = await banco.materiais.get(it.codigo);
        if (!mat) throw new Error(`Material ${it.codigo} não existe.`);
        const atualizado = { ...mat, ...entrar(mat, it.quantidade, it.valorUnitario) };
        await banco.materiais.put(atualizado);
        await banco.movEstoque.add(linhaEstoque(atualizado, 'Entrada', it.quantidade, it.valorUnitario, quando, documento, e.fornecedorNome));
        itens.push(it);
      } else {
        const tombamentos = proximosTombamentos(usados, it.quantidade);
        usados.push(...tombamentos);
        for (const numero of tombamentos) {
          const bem: Bem = {
            numero,
            chave: chaveTombamento(numero),
            tipo: it.tipo,
            descricao: it.descricao,
            sala: SALA_ALMOX,
            responsavel: 'Almoxarifado',
            estado: 'Novo',
          };
          await banco.bens.add(bem);
          await banco.movimentacoes.add({ ...mov(bem, 'Incorporação', SALA_ALMOX, `${documento} · ${e.fornecedorNome}`), origem: e.fornecedorNome, quando });
        }
        itens.push({ ...it, tombamentos });
      }
    }
    const novo: Entrada = { ...e, itens, status: 'definitivo', atestadoEm: quando, atestadoPor: por };
    await banco.entradas.put(novo);
    return novo;
  });
}

export async function recusarEntrada(banco: BancoPatrimonio, id: string, motivo: string, quando = Date.now()): Promise<Entrada> {
  if (!motivo.trim()) throw new Error('Informe o motivo da recusa.');
  return banco.transaction('rw', banco.entradas, async () => {
    const e = await banco.entradas.get(id);
    if (!e) throw new Error('Entrada não encontrada.');
    if (e.status !== 'aguardando') throw new Error('Esta entrada já foi concluída.');
    const novo: Entrada = { ...e, status: 'recusado', recusadoEm: quando, motivoRecusa: motivo.trim() };
    await banco.entradas.put(novo);
    return novo;
  });
}

/* ---------------- Consultas ---------------- */

export const valorItemEntrada = (it: ItemEntrada) => it.quantidade * it.valorUnitario;
export const valorEntrada = (e: Entrada) => e.itens.reduce((t, it) => t + valorItemEntrada(it), 0);
export const valorItemDespacho = (it: ItemDespacho) => (it.kind === 'consumo' ? it.quantidade * it.custoMedio : 0);
export const valorDespacho = (d: Despacho) => d.itens.reduce((t, it) => t + valorItemDespacho(it), 0);
export const valorEstoque = (mats: Material[]) => mats.reduce((t, m) => t + m.saldo * m.custoMedio, 0);
