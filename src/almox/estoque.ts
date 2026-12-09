/**
 * Regras do estoque do almoxarifado, sem banco: fáceis de testar.
 *
 * Valores em centavos (inteiros). O estoque é valorado pelo preço médio
 * ponderado das compras (Lei 4.320/1964, art. 106, III): cada entrada
 * recalcula o custo médio; a saída usa o custo médio vigente.
 */
export interface Saldo {
  saldo: number;
  /** Custo médio unitário, em centavos. */
  custoMedio: number;
}

export class EstoqueInsuficiente extends Error {
  constructor(
    readonly disponivel: number,
    readonly pedido: number,
  ) {
    super(`Saldo insuficiente: há ${disponivel}, pedido ${pedido}.`);
    this.name = 'EstoqueInsuficiente';
  }
}

function quantidadeValida(qtd: number) {
  if (!Number.isInteger(qtd) || qtd <= 0) throw new Error('A quantidade deve ser um número inteiro maior que zero.');
}

export function entrar(atual: Saldo, qtd: number, valorUnitario: number): Saldo {
  quantidadeValida(qtd);
  if (!Number.isFinite(valorUnitario) || valorUnitario < 0) throw new Error('Valor unitário inválido.');
  const saldo = atual.saldo + qtd;
  const total = atual.saldo * atual.custoMedio + qtd * valorUnitario;
  return { saldo, custoMedio: Math.round(total / saldo) };
}

export function sair(atual: Saldo, qtd: number): Saldo {
  quantidadeValida(qtd);
  if (qtd > atual.saldo) throw new EstoqueInsuficiente(atual.saldo, qtd);
  return { saldo: atual.saldo - qtd, custoMedio: atual.custoMedio };
}

export type Situacao = 'zerado' | 'baixo' | 'ok';

export function situacao(saldo: number, minimo: number): Situacao {
  if (saldo <= 0) return 'zerado';
  if (saldo < minimo) return 'baixo';
  return 'ok';
}

export const NOME_SITUACAO: Record<Situacao, string> = {
  zerado: 'Zerado',
  baixo: 'Abaixo do mínimo',
  ok: 'Em estoque',
};

/** Próximo número de documento do ano: GR-2026-0001, ENT-2026-0002… */
export function proximoNumero(prefixo: string, ano: number, existentes: Iterable<string>): string {
  const base = `${prefixo}-${ano}-`;
  let maior = 0;
  for (const id of existentes) {
    if (!id.startsWith(base)) continue;
    const n = Number(id.slice(base.length));
    if (Number.isInteger(n) && n > maior) maior = n;
  }
  return base + String(maior + 1).padStart(4, '0');
}

/** Próximo código de material do catálogo: MAT-0001… */
export function proximoCodigoMaterial(existentes: Iterable<string>): string {
  let maior = 0;
  for (const c of existentes) {
    const m = /^MAT-(\d+)$/.exec(c);
    if (m) maior = Math.max(maior, Number(m[1]));
  }
  return 'MAT-' + String(maior + 1).padStart(4, '0');
}

/**
 * Tombamentos para bens permanentes incorporados por uma entrada: série
 * própria a partir de `inicio`, continuando do maior número já usado nela.
 */
export function proximosTombamentos(existentes: Iterable<string>, quantidade: number, inicio = '0015001'): string[] {
  quantidadeValida(quantidade);
  const largura = inicio.length;
  const primeiro = Number(inicio);
  const serie = Math.floor(primeiro / 1000);
  let maior = primeiro - 1;
  for (const n of existentes) {
    if (!/^\d+$/.test(n) || n.length !== largura) continue;
    const v = Number(n);
    if (Math.floor(v / 1000) === serie && v > maior) maior = v;
  }
  return Array.from({ length: quantidade }, (_, i) => String(maior + 1 + i).padStart(largura, '0'));
}
