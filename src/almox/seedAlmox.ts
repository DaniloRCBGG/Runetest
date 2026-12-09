import type { Despacho, Entrada, Fornecedor, Material, MovEstoque, Servidor } from '../data/types';
import { completarCnpj } from './cnpj';
import { entrar, sair } from './estoque';

export const OPERADOR = 'Operador do almoxarifado';

/** Setores do órgão fictício e a sala de cada um. */
export const SETORES: readonly { setor: string; sala: string }[] = [
  { setor: 'Protocolo Geral', sala: 'Sala 101 – Protocolo' },
  { setor: 'Tecnologia da Informação', sala: 'Sala 105 – Tecnologia' },
  { setor: 'Setor Administrativo', sala: 'Sala 204 – Administração' },
  { setor: 'Diretoria', sala: 'Sala 301 – Diretoria' },
  { setor: 'Gestão Documental', sala: 'Arquivo' },
  { setor: 'Atendimento ao Público', sala: 'Recepção' },
  { setor: 'Comunicação Social', sala: 'Auditório' },
];

const salaDo = (setor: string) => SETORES.find((s) => s.setor === setor)!.sala;
const sv = (matricula: string, nome: string, setor: string): Servidor => ({ matricula, nome, setor, sala: salaDo(setor) });

/** Servidores fictícios. */
export const SERVIDORES_INICIAIS: readonly Servidor[] = [
  sv('10234', 'Ana Ribeiro', 'Tecnologia da Informação'),
  sv('10311', 'Bruno Carvalho', 'Setor Administrativo'),
  sv('10457', 'Carla Mendes', 'Diretoria'),
  sv('10502', 'Diego Fernandes', 'Protocolo Geral'),
  sv('10618', 'Elisa Nogueira', 'Gestão Documental'),
  sv('10726', 'Fábio Teixeira', 'Atendimento ao Público'),
  sv('10833', 'Gabriela Lopes', 'Comunicação Social'),
  sv('10941', 'Henrique Prado', 'Tecnologia da Informação'),
];

/** Fornecedores fictícios (CNPJs com dígitos válidos, gerados para a demonstração). */
export const FORNECEDORES_INICIAIS: readonly Omit<Fornecedor, 'desde'>[] = [
  { cnpj: completarCnpj('482917350001'), razaoSocial: 'Papelaria Modelo Ltda.', contato: 'Marina', telefone: '(21) 3000-0101', email: 'vendas@papelariamodelo.exemplo' },
  { cnpj: completarCnpj('573018460001'), razaoSocial: 'Distribuidora Alfa Suprimentos Ltda.', contato: 'Rogério', telefone: '(21) 3000-0202', email: 'pedidos@alfasuprimentos.exemplo' },
  { cnpj: completarCnpj('664129570001'), razaoSocial: 'Móveis Exemplo Indústria Ltda.', contato: 'Patrícia', telefone: '(21) 3000-0303', email: 'contratos@moveisexemplo.exemplo' },
];

const m = (
  codigo: string,
  nome: string,
  unidade: string,
  tipo: Material['tipo'],
  estoqueMinimo: number,
  saldo: number,
  custoMedio: number,
  localizacao: string,
): Material => ({ codigo, nome, unidade, tipo, estoqueMinimo, saldo, custoMedio, localizacao });

/** Catálogo com o saldo de implantação (antes dos documentos de exemplo). */
export const MATERIAIS_IMPLANTACAO: readonly Material[] = [
  m('MAT-0001', 'Papel A4 75 g/m²', 'resma', 'resma', 100, 160, 2490, 'Corredor A · Prateleira 1'),
  m('MAT-0002', 'Papel ofício 75 g/m²', 'resma', 'resma', 30, 18, 2750, 'Corredor A · Prateleira 2'),
  m('MAT-0003', 'Toner preto para impressora laser', 'cartucho', 'toner', 6, 14, 28900, 'Corredor B · Armário 1'),
  m('MAT-0004', 'Caneta esferográfica azul (cx. c/ 50)', 'caixa', 'caixa', 10, 25, 3950, 'Corredor B · Prateleira 3'),
  m('MAT-0005', 'Pasta suspensa (pct. c/ 10)', 'pacote', 'caixa', 15, 40, 2280, 'Corredor C · Prateleira 1'),
  m('MAT-0006', 'Caixa-arquivo polionda', 'unidade', 'caixa', 50, 0, 690, 'Corredor C · Prateleira 4'),
  m('MAT-0007', 'Envelope pardo A4 (pct. c/ 100)', 'pacote', 'caixa', 5, 9, 4590, 'Corredor C · Prateleira 2'),
];

const DIA = 86_400_000;
const HORA = 3_600_000;

export interface DadosAlmox {
  materiais: Material[];
  fornecedores: Fornecedor[];
  servidores: Servidor[];
  entradas: Entrada[];
  despachos: Despacho[];
  movEstoque: MovEstoque[];
}

/**
 * Monta o almoxarifado de exemplo com algumas movimentações já feitas,
 * usando as mesmas regras de cálculo do app: o saldo de cada material é
 * sempre igual ao da última linha da sua ficha de estoque.
 */
export function montarAlmoxInicial(agora = Date.now()): DadosAlmox {
  const ano = new Date(agora).getFullYear();
  const materiais = new Map(MATERIAIS_IMPLANTACAO.map((x) => [x.codigo, { ...x }]));
  const movEstoque: MovEstoque[] = [];
  const [papelaria, alfa, moveis] = FORNECEDORES_INICIAIS;
  const fornecedores = FORNECEDORES_INICIAIS.map((f, i) => ({ ...f, desde: agora - (400 - i * 90) * DIA }));
  const servidores = SERVIDORES_INICIAIS.map((s) => ({ ...s }));
  const servidor = (mat: string) => ({ ...servidores.find((s) => s.matricula === mat)! });

  const registrar = (codigo: string, tipo: MovEstoque['tipo'], qtd: number, valor: number, quando: number, documento: string, contraparte: string) => {
    const mat = materiais.get(codigo)!;
    movEstoque.push({
      quando,
      codigo,
      nome: mat.nome,
      tipo,
      quantidade: qtd,
      valorUnitario: valor,
      saldoApos: mat.saldo,
      custoMedioApos: mat.custoMedio,
      documento,
      contraparte,
    });
  };

  // Implantação do saldo inicial
  const t0 = agora - 30 * DIA;
  for (const mat of materiais.values()) registrar(mat.codigo, 'Implantação', mat.saldo, mat.custoMedio, t0, 'Implantação', 'Inventário inicial');

  const entradaDef = (codigo: string, qtd: number, valor: number) => {
    const mat = materiais.get(codigo)!;
    Object.assign(mat, entrar(mat, qtd, valor));
    return { kind: 'consumo' as const, codigo, nome: mat.nome, unidade: mat.unidade, quantidade: qtd, valorUnitario: valor };
  };

  // ENT-0001: leva de papel e canetas, já conferida
  const t1 = agora - 10 * DIA;
  const ent1: Entrada = {
    id: `ENT-${ano}-0001`,
    criadaEm: t1,
    fornecedorCnpj: papelaria.cnpj,
    fornecedorNome: papelaria.razaoSocial,
    notaFiscal: '000.184.233',
    empenho: `${ano}NE000112`,
    itens: [entradaDef('MAT-0001', 100, 2650), entradaDef('MAT-0004', 10, 3990)],
    status: 'definitivo',
    recebidoPor: OPERADOR,
    atestadoEm: t1 + 4 * HORA,
    atestadoPor: 'Comissão de recebimento',
  };
  for (const it of ent1.itens) if (it.kind === 'consumo') registrar(it.codigo, 'Entrada', it.quantidade, it.valorUnitario, ent1.atestadoEm!, `${ent1.id} · NF ${ent1.notaFiscal}`, papelaria.razaoSocial);

  const saida = (codigo: string, qtd: number) => {
    const mat = materiais.get(codigo)!;
    Object.assign(mat, sair(mat, qtd));
    return { kind: 'consumo' as const, codigo, nome: mat.nome, unidade: mat.unidade, quantidade: qtd, custoMedio: mat.custoMedio };
  };
  const despacho = (n: number, quando: number, mat: string, itens: [string, number][], status: Despacho['status'], observacao?: string): Despacho => {
    const s = servidor(mat);
    const d: Despacho = {
      id: `GR-${ano}-${String(n).padStart(4, '0')}`,
      quando,
      servidor: s,
      itens: itens.map(([c, q]) => saida(c, q)),
      status,
      despachadoPor: OPERADOR,
      ...(observacao ? { observacao } : {}),
      ...(status === 'recebido' ? { recebidoEm: quando + 2 * HORA } : {}),
    };
    for (const it of d.itens) if (it.kind === 'consumo') registrar(it.codigo, 'Saída', it.quantidade, it.custoMedio, quando, d.id, `${s.nome} · ${s.setor}`);
    return d;
  };

  const despachos = [
    despacho(1, agora - 6 * DIA, '10234', [['MAT-0001', 10], ['MAT-0003', 2]], 'recebido'),
    despacho(2, agora - 2 * DIA, '10311', [['MAT-0001', 25], ['MAT-0005', 4]], 'recebido', 'Reposição mensal do setor'),
    despacho(3, agora - 3 * HORA, '10502', [['MAT-0001', 20], ['MAT-0004', 1]], 'transito'),
  ];

  // Levas que chegaram e aguardam conferência (não mexem no estoque ainda)
  const ent2: Entrada = {
    id: `ENT-${ano}-0002`,
    criadaEm: agora - 1 * DIA,
    fornecedorCnpj: moveis.cnpj,
    fornecedorNome: moveis.razaoSocial,
    notaFiscal: '000.009.871',
    empenho: `${ano}NE000140`,
    itens: [
      { kind: 'permanente', descricao: 'Cadeira giratória com braços', tipo: 'cadeira-giratoria', quantidade: 2, valorUnitario: 89000 },
      { kind: 'permanente', descricao: 'Mesa em L 1,40 × 1,40 m', tipo: 'mesa-l', quantidade: 1, valorUnitario: 145000 },
    ],
    status: 'aguardando',
    recebidoPor: OPERADOR,
  };
  const caixaArquivo = materiais.get('MAT-0006')!;
  const toner = materiais.get('MAT-0003')!;
  const ent3: Entrada = {
    id: `ENT-${ano}-0003`,
    criadaEm: agora - 5 * HORA,
    fornecedorCnpj: alfa.cnpj,
    fornecedorNome: alfa.razaoSocial,
    notaFiscal: '000.051.604',
    empenho: `${ano}NE000151`,
    itens: [
      { kind: 'consumo', codigo: caixaArquivo.codigo, nome: caixaArquivo.nome, unidade: caixaArquivo.unidade, quantidade: 120, valorUnitario: 650 },
      { kind: 'consumo', codigo: toner.codigo, nome: toner.nome, unidade: toner.unidade, quantidade: 6, valorUnitario: 29900 },
    ],
    status: 'aguardando',
    recebidoPor: OPERADOR,
  };

  return {
    materiais: [...materiais.values()],
    fornecedores,
    servidores,
    entradas: [ent1, ent2, ent3],
    despachos,
    movEstoque,
  };
}
