import { chaveTombamento } from './lookup';
import { TIPOS, type Grupo } from './tipos';
import type { Bem } from './types';

/** Minúsculas e sem acentos, para a busca ignorar "giratória" × "giratoria". */
export const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/**
 * Busca no inventário por número (com ou sem zeros), descrição, sala,
 * responsável ou tipo. Todas as palavras precisam aparecer.
 */
export function filtrarInventario<T extends Pick<Bem, 'numero' | 'descricao' | 'sala' | 'responsavel' | 'tipo'>>(
  bens: readonly T[],
  { busca = '', grupo }: { busca?: string; grupo?: Grupo | null },
): T[] {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  return bens.filter((b) => {
    if (grupo && TIPOS[b.tipo].grupo !== grupo) return false;
    if (!palavras.length) return true;
    const texto = semAcento(`${b.numero} ${b.descricao} ${b.sala} ${b.responsavel} ${TIPOS[b.tipo].nome}`);
    const chave = chaveTombamento(b.numero);
    return palavras.every((p) => {
      if (texto.includes(p)) return true;
      const pc = chaveTombamento(p);
      return /^\d+$/.test(pc) && chave.includes(pc);
    });
  });
}

/** Quantos bens há em cada grupo (para os chips de filtro). */
export function contarPorGrupo(bens: readonly Pick<Bem, 'tipo'>[]): Record<Grupo, number> {
  const c: Record<Grupo, number> = { cadeiras: 0, mesas: 0, resmas: 0, outros: 0 };
  for (const b of bens) c[TIPOS[b.tipo].grupo]++;
  return c;
}
