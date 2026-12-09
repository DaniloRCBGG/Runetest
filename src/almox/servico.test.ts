import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { BancoPatrimonio, redefinirDemonstracao } from '../data/db';
import { BENS_INICIAIS } from '../data/seed';
import { atestarEntrada, cancelarDespacho, confirmarRecebimento, despachar, recusarEntrada, registrarEntrada, salvarServidor, valorEntrada } from './servico';
import { FORNECEDORES_INICIAIS, MATERIAIS_IMPLANTACAO, SERVIDORES_INICIAIS, montarAlmoxInicial } from './seedAlmox';
import { completarCnpj } from './cnpj';

let n = 0;
const abertos: BancoPatrimonio[] = [];
function novoBanco() {
  const b = new BancoPatrimonio(`almox-${n++}`);
  abertos.push(b);
  return b;
}
afterEach(async () => {
  for (const b of abertos.splice(0)) await b.delete();
});

const ANA = SERVIDORES_INICIAIS[0];
/** Conferência por leitura para os bens do pedido (como a tela faz). */
const lidos = (...nums: string[]) => Object.fromEntries(nums.map((n) => [n, { quando: 1, via: 'leitura' as const, lido: n }]));
const ano = new Date().getFullYear();

describe('dados de exemplo do almoxarifado', () => {
  it('saldo de cada material é o da última linha da sua ficha', () => {
    const d = montarAlmoxInicial(Date.UTC(2026, 5, 1));
    for (const m of d.materiais) {
      const linhas = d.movEstoque.filter((l) => l.codigo === m.codigo);
      expect(linhas.at(-1)!.saldoApos).toBe(m.saldo);
      const soma = linhas.reduce((t, l) => t + (l.tipo === 'Saída' ? -l.quantidade : l.quantidade), 0);
      expect(soma).toBe(m.saldo);
    }
    expect(d.materiais.some((m) => m.saldo === 0)).toBe(true);
    expect(d.materiais.some((m) => m.saldo > 0 && m.saldo < m.estoqueMinimo)).toBe(true);
    expect(d.entradas.filter((e) => e.status === 'aguardando')).toHaveLength(2);
    expect(d.despachos.filter((x) => x.status === 'transito')).toHaveLength(1);
    expect(d.despachos[0].id).toBe('GR-2026-0001');
  });

  it('banco novo já vem com o almoxarifado', async () => {
    const b = novoBanco();
    expect(await b.materiais.count()).toBe(MATERIAIS_IMPLANTACAO.length);
    expect(await b.fornecedores.count()).toBe(FORNECEDORES_INICIAIS.length);
    expect(await b.servidores.count()).toBe(SERVIDORES_INICIAIS.length);
    expect(await b.despachos.count()).toBe(3);
  });
});

describe('despacho', () => {
  it('dá baixa no estoque, grava a ficha, move o bem e gera a guia', async () => {
    const b = novoBanco();
    const antes = (await b.materiais.get('MAT-0001'))!;
    const d = await despachar(b, {
      servidor: ANA,
      consumo: [{ codigo: 'MAT-0001', quantidade: 5 }, { codigo: 'MAT-0001', quantidade: 3 }],
      bens: ['0012351'],
      conferencias: lidos('0012351'),
      observacao: ' urgente ',
    });
    expect(d.id).toBe(`GR-${ano}-0004`);
    expect(d.status).toBe('transito');
    expect(d.observacao).toBe('urgente');
    expect(d.itens).toHaveLength(2);
    const depois = (await b.materiais.get('MAT-0001'))!;
    expect(depois.saldo).toBe(antes.saldo - 8);
    expect(d.itens[1]).toMatchObject({ kind: 'permanente', numero: '0012351', conferido: { via: 'leitura', lido: '0012351' } });
    const linha = (await b.movEstoque.where('documento').equals(d.id).toArray())[0];
    expect(linha).toMatchObject({ tipo: 'Saída', quantidade: 8, saldoApos: depois.saldo, contraparte: 'Ana Ribeiro · Tecnologia da Informação' });
    const bem = (await b.bens.get('0012351'))!;
    expect(bem.sala).toBe(ANA.sala);
    expect(bem.responsavel).toBe('Ana Ribeiro');
    const hist = await b.movimentacoes.where('numero').equals('0012351').toArray();
    expect(hist.at(-1)).toMatchObject({ acao: 'Despacho', origem: 'Almoxarifado', destino: ANA.sala });
  });

  it('saldo insuficiente não grava nada', async () => {
    const b = novoBanco();
    const antes = (await b.materiais.get('MAT-0001'))!;
    await expect(
      despachar(b, { servidor: ANA, consumo: [{ codigo: 'MAT-0001', quantidade: 1 }, { codigo: 'MAT-0006', quantidade: 1 }], bens: ['0012351'], conferencias: lidos('0012351') }),
    ).rejects.toThrow(/Caixa-arquivo.*insuficiente/);
    expect((await b.materiais.get('MAT-0001'))!.saldo).toBe(antes.saldo);
    expect((await b.bens.get('0012351'))!.sala).toBe('Almoxarifado');
    expect(await b.despachos.count()).toBe(3);
  });

  it('recusa bem fora do almoxarifado, despacho vazio e servidor desconhecido', async () => {
    const b = novoBanco();
    await expect(despachar(b, { servidor: ANA, consumo: [], bens: ['0012345'], conferencias: lidos('0012345') })).rejects.toThrow(/não está no almoxarifado/);
    await expect(despachar(b, { servidor: ANA, consumo: [], bens: [] })).rejects.toThrow(/ao menos um item/);
    await expect(despachar(b, { servidor: { ...ANA, matricula: '99999' }, consumo: [{ codigo: 'MAT-0001', quantidade: 1 }], bens: [] })).rejects.toThrow(/não cadastrado/);
  });

  it('confirmar recebimento e cancelar com estorno', async () => {
    const b = novoBanco();
    const saldo0 = (await b.materiais.get('MAT-0003'))!.saldo;
    const d = await despachar(b, { servidor: ANA, consumo: [{ codigo: 'MAT-0003', quantidade: 2 }], bens: ['0013007'], conferencias: lidos('0013007') });
    const c = await cancelarDespacho(b, d.id, 'Setor pediu errado');
    expect(c.status).toBe('cancelado');
    expect((await b.materiais.get('MAT-0003'))!.saldo).toBe(saldo0);
    expect((await b.bens.get('0013007'))!.sala).toBe('Almoxarifado');
    const est = await b.movEstoque.where('codigo').equals('MAT-0003').toArray();
    expect(est.at(-1)).toMatchObject({ tipo: 'Estorno', quantidade: 2, saldoApos: saldo0 });
    await expect(confirmarRecebimento(b, d.id)).rejects.toThrow(/não está em trânsito/);

    const d2 = await despachar(b, { servidor: ANA, consumo: [{ codigo: 'MAT-0003', quantidade: 1 }], bens: [] });
    expect((await confirmarRecebimento(b, d2.id)).status).toBe('recebido');
    await expect(cancelarDespacho(b, d2.id, '')).rejects.toThrow(/em trânsito/);
  });
});

describe('conferência obrigatória dos bens', () => {
  it('sem conferência, ou conferido com outro número, não despacha nada', async () => {
    const b = novoBanco();
    const saldo = (await b.materiais.get('MAT-0001'))!.saldo;
    const pedido = { servidor: ANA, consumo: [{ codigo: 'MAT-0001', quantidade: 1 }], bens: ['0012351', '0013007'] };
    await expect(despachar(b, pedido)).rejects.toThrow(/0012351, 0013007 ainda não foram conferidos/);
    await expect(despachar(b, { ...pedido, conferencias: lidos('0012351') })).rejects.toThrow(/0013007 ainda não foi conferido/);
    await expect(
      despachar(b, { ...pedido, conferencias: { ...lidos('0012351'), '0013007': { quando: 1, via: 'leitura', lido: '0012345' } } }),
    ).rejects.toThrow(/0013007/);
    expect((await b.materiais.get('MAT-0001'))!.saldo).toBe(saldo);
    expect((await b.bens.get('0012351'))!.sala).toBe('Almoxarifado');
    expect(await b.despachos.count()).toBe(3);
  });
  it('aceita número digitado (etiqueta ilegível) e registra a via', async () => {
    const b = novoBanco();
    const d = await despachar(b, { servidor: ANA, consumo: [], bens: ['0013007'], conferencias: { '0013007': { quando: 5, via: 'digitado', lido: '13007' } } });
    expect(d.itens[0]).toMatchObject({ conferido: { via: 'digitado', lido: '13007', quando: 5 } });
  });
  it('material de consumo não precisa de conferência', async () => {
    const b = novoBanco();
    await expect(despachar(b, { servidor: ANA, consumo: [{ codigo: 'MAT-0001', quantidade: 1 }], bens: [] })).resolves.toBeDefined();
  });
});

describe('recebimento', () => {
  const novo = { cnpj: completarCnpj('112223330001'), razaoSocial: 'Comercial Nova Era Ltda.', contato: 'Lia' };

  it('provisório não mexe no estoque; definitivo soma, recalcula custo e tomba bens', async () => {
    const b = novoBanco();
    const papel = (await b.materiais.get('MAT-0001'))!;
    const e = await registrarEntrada(b, {
      fornecedor: novo,
      notaFiscal: '123',
      empenho: '2026NE1',
      itens: [
        { kind: 'consumo', codigo: 'MAT-0001', quantidade: 10, valorUnitario: 3000 },
        { kind: 'novo', nome: 'Grampeador 26/6', unidade: 'unidade', tipo: 'caixa', estoqueMinimo: 5, quantidade: 4, valorUnitario: 1890 },
        { kind: 'permanente', descricao: 'Cadeira fixa empilhável', tipo: 'cadeira-fixa', quantidade: 3, valorUnitario: 32000 },
      ],
    });
    expect(e.id).toBe(`ENT-${ano}-0004`);
    expect(e.status).toBe('aguardando');
    expect(valorEntrada(e)).toBe(10 * 3000 + 4 * 1890 + 3 * 32000);
    expect((await b.fornecedores.get(novo.cnpj))?.razaoSocial).toBe('Comercial Nova Era Ltda.');
    expect((await b.materiais.get('MAT-0001'))!.saldo).toBe(papel.saldo);
    const grampeador = (await b.materiais.get('MAT-0008'))!;
    expect(grampeador).toMatchObject({ nome: 'Grampeador 26/6', saldo: 0 });

    const ok = await atestarEntrada(b, e.id, 'Fulano');
    expect(ok.status).toBe('definitivo');
    const p2 = (await b.materiais.get('MAT-0001'))!;
    expect(p2.saldo).toBe(papel.saldo + 10);
    expect(p2.custoMedio).toBe(Math.round((papel.saldo * papel.custoMedio + 10 * 3000) / (papel.saldo + 10)));
    expect((await b.materiais.get('MAT-0008'))!).toMatchObject({ saldo: 4, custoMedio: 1890 });
    const perm = ok.itens.find((i) => i.kind === 'permanente');
    expect(perm?.kind === 'permanente' && perm.tombamentos).toEqual(['0015001', '0015002', '0015003']);
    const bem = (await b.bens.get('0015002'))!;
    expect(bem).toMatchObject({ sala: 'Almoxarifado', estado: 'Novo', tipo: 'cadeira-fixa', chave: '15002' });
    expect((await b.movimentacoes.where('numero').equals('0015002').first())?.acao).toBe('Incorporação');
    await expect(atestarEntrada(b, e.id)).rejects.toThrow(/já foi concluída/);
  });

  it('fornecedor conhecido não é duplicado e a série de tombamento continua', async () => {
    const b = novoBanco();
    const conhecido = FORNECEDORES_INICIAIS[2];
    const e1 = await registrarEntrada(b, { fornecedor: { ...conhecido, razaoSocial: 'outro nome' }, notaFiscal: '9', empenho: '', itens: [{ kind: 'permanente', descricao: 'Mesa', tipo: 'mesa-reta', quantidade: 1, valorUnitario: 1 }] });
    expect(e1.fornecedorNome).toBe(conhecido.razaoSocial);
    expect(await b.fornecedores.count()).toBe(FORNECEDORES_INICIAIS.length);
    await atestarEntrada(b, `ENT-${ano}-0002`); // leva de exemplo: 3 bens
    const ok = await atestarEntrada(b, e1.id);
    const it = ok.itens[0];
    expect(it.kind === 'permanente' && it.tombamentos).toEqual(['0015004']);
  });

  it('validações e recusa', async () => {
    const b = novoBanco();
    const item = [{ kind: 'consumo' as const, codigo: 'MAT-0001', quantidade: 1, valorUnitario: 1 }];
    await expect(registrarEntrada(b, { fornecedor: { ...novo, cnpj: '11222333000182' }, notaFiscal: '1', empenho: '', itens: item })).rejects.toThrow(/CNPJ/);
    await expect(registrarEntrada(b, { fornecedor: novo, notaFiscal: ' ', empenho: '', itens: item })).rejects.toThrow(/nota fiscal/);
    await expect(registrarEntrada(b, { fornecedor: novo, notaFiscal: '1', empenho: '', itens: [] })).rejects.toThrow(/ao menos um item/);
    await expect(registrarEntrada(b, { fornecedor: novo, notaFiscal: '1', empenho: '', itens: [{ ...item[0], quantidade: 0 }] })).rejects.toThrow(/Quantidade/);
    expect(await b.fornecedores.get(novo.cnpj)).toBeUndefined();
    const saldo = (await b.materiais.get('MAT-0006'))!.saldo;
    const r = await recusarEntrada(b, `ENT-${ano}-0003`, 'Caixas amassadas');
    expect(r).toMatchObject({ status: 'recusado', motivoRecusa: 'Caixas amassadas' });
    expect((await b.materiais.get('MAT-0006'))!.saldo).toBe(saldo);
    await expect(recusarEntrada(b, `ENT-${ano}-0002`, ' ')).rejects.toThrow(/motivo/);
  });
});

describe('servidores, redefinição e migração', () => {
  it('cadastra servidor validando a matrícula', async () => {
    const b = novoBanco();
    await expect(salvarServidor(b, { matricula: 'ab', nome: 'X', setor: 'S', sala: 'Y' })).rejects.toThrow(/Matrícula/);
    const s = await salvarServidor(b, { matricula: ' 20001 ', nome: ' Joana Lima ', setor: 'Diretoria', sala: 'Sala 301 – Diretoria' });
    expect(await b.servidores.get('20001')).toEqual(s);
  });

  it('redefinir volta o almoxarifado ao exemplo', async () => {
    const b = novoBanco();
    await despachar(b, { servidor: ANA, consumo: [{ codigo: 'MAT-0001', quantidade: 1 }], bens: [] });
    await redefinirDemonstracao(b);
    expect(await b.despachos.count()).toBe(3);
    expect(await b.bens.count()).toBe(BENS_INICIAIS.length);
    expect(await b.movimentacoes.count()).toBe(0);
  });

  it('migra da versão 2: bens e histórico mantidos, almoxarifado criado', async () => {
    const nome = `almox-mig-${n++}`;
    const v2 = new Dexie(nome);
    v2.version(1).stores({ bens: 'numero, chave, sala', movimentacoes: '++id, quando, numero, chave' });
    v2.version(2).stores({ bens: 'numero, chave, sala, tipo' });
    await v2.table('bens').bulkAdd([
      { numero: '0012345', chave: '12345', tipo: 'cadeira-giratoria', descricao: 'Mudada pelo usuário', sala: 'Arquivo', responsavel: 'X', estado: 'Bom' },
    ]);
    await v2.table('movimentacoes').add({ quando: 1, numero: '0012345', chave: '12345', acao: 'Transferência', origem: 'A', destino: 'Arquivo', descricao: 'x' });
    v2.close();
    const b = new BancoPatrimonio(nome);
    abertos.push(b);
    expect((await b.bens.get('0012345'))?.descricao).toBe('Mudada pelo usuário');
    expect(await b.bens.get('0012351')).toBeDefined();
    expect(await b.movimentacoes.count()).toBe(1);
    expect(await b.materiais.count()).toBe(MATERIAIS_IMPLANTACAO.length);
  });
});
