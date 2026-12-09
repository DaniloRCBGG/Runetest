/**
 * Chave de busca de um número de tombamento.
 *
 * Etiquetas reais variam: o ITF precisa de quantidade par de dígitos e ganha
 * um zero na frente, sistemas antigos imprimem com ou sem zeros à esquerda,
 * alguns códigos trazem hífen ou espaço. A chave ignora tudo isso:
 * maiúsculas, só letras e dígitos e, se for só dígitos, sem zeros à esquerda.
 */
export function chaveTombamento(texto: string): string {
  const limpo = texto.toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (/^\d+$/.test(limpo)) return limpo.replace(/^0+(?=\d)/, '');
  return limpo;
}

export interface ComNumero {
  numero: string;
}

/**
 * Procura o bem pelo número lido. Igualdade exata tem prioridade;
 * depois vale a chave normalizada. Texto vazio nunca encontra nada.
 */
export function encontrarBem<T extends ComNumero>(bens: readonly T[], texto: string): T | undefined {
  const t = texto.trim();
  if (!t) return undefined;
  const exato = bens.find((b) => b.numero === t);
  if (exato) return exato;
  const chave = chaveTombamento(t);
  if (!chave) return undefined;
  return bens.find((b) => chaveTombamento(b.numero) === chave);
}
