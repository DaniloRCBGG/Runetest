/**
 * Conferência do despacho: antes de concluir, cada bem permanente precisa ter
 * a etiqueta de tombamento lida (ou, se ilegível, o número digitado) e o
 * número tem de ser de um dos bens do despacho.
 */
import { chaveTombamento, encontrarBem } from '../data/lookup';
import type { Bem } from '../data/types';

export type ViaConferencia = 'leitura' | 'foto' | 'digitado';

export interface Conferencia {
  quando: number;
  via: ViaConferencia;
  /** Texto exatamente como foi lido/digitado. */
  lido: string;
}

export type ResultadoConferencia =
  /** O número é de um bem do despacho ainda não conferido. */
  | { tipo: 'confere'; bem: Bem; lido: string }
  /** Bem do despacho que já tinha sido conferido. */
  | { tipo: 'repetido'; bem: Bem; lido: string }
  /** Bem cadastrado, mas que não está neste despacho. */
  | { tipo: 'fora'; bem: Bem; lido: string }
  /** Número que não é de nenhum bem cadastrado. */
  | { tipo: 'desconhecido'; lido: string };

/**
 * Avalia os números lidos de uma etiqueta (o leitor pode devolver mais de um,
 * ex.: com e sem dígito verificador). Vale o primeiro que for de um bem do
 * despacho; senão, o primeiro que for de algum bem cadastrado.
 */
export function avaliarLeitura(
  lidos: readonly string[],
  noDespacho: readonly Bem[],
  conferidos: ReadonlySet<string>,
  cadastro: readonly Bem[],
): ResultadoConferencia | null {
  const textos = lidos.map((t) => t.trim()).filter(Boolean);
  if (!textos.length) return null;
  for (const lido of textos) {
    const bem = encontrarBem(noDespacho, lido);
    if (bem) return conferidos.has(bem.numero) ? { tipo: 'repetido', bem, lido } : { tipo: 'confere', bem, lido };
  }
  for (const lido of textos) {
    const bem = encontrarBem(cadastro, lido);
    if (bem) return { tipo: 'fora', bem, lido };
  }
  return { tipo: 'desconhecido', lido: textos[0] };
}

/** Números do despacho que ainda faltam conferir. */
export function faltamConferir(noDespacho: readonly string[], conferencias: Readonly<Record<string, Conferencia | undefined>>): string[] {
  return noDespacho.filter((n) => !conferencias[n]);
}

/** A conferência guardada bate com o bem? (protege contra adulteração do pedido) */
export function conferenciaValida(numero: string, c: Conferencia | undefined): c is Conferencia {
  return !!c && !!chaveTombamento(c.lido) && chaveTombamento(c.lido) === chaveTombamento(numero);
}

export const NOME_VIA: Record<ViaConferencia, string> = {
  leitura: 'leitura da etiqueta',
  foto: 'foto da etiqueta',
  digitado: 'número digitado',
};
