import { chaveTombamento } from './lookup';
import type { Movimentacao } from './types';

/**
 * Filtro do histórico por número: aceita parte do número, com ou sem
 * zeros à esquerda ("2345", "0012345" e "12345" acham 0012345).
 */
export function filtrarPorNumero<T extends Pick<Movimentacao, 'numero'>>(movs: readonly T[], filtro: string): T[] {
  const f = filtro.trim().toUpperCase();
  if (!f) return [...movs];
  const chave = chaveTombamento(f);
  return movs.filter((m) => m.numero.toUpperCase().includes(f) || (!!chave && chaveTombamento(m.numero).includes(chave)));
}
