import { mov, type BancoPatrimonio } from '../data/db';
import type { Bem, FotoBem } from '../data/types';

/** Limite por bem: o suficiente para frente, lados, etiqueta e avarias. */
export const MAX_FOTOS_POR_BEM = 12;

export interface FotoPreparada {
  imagem: Blob;
  miniatura: Blob;
  largura: number;
  altura: number;
}

/**
 * Vincula uma foto ao bem. A primeira vira a foto principal (substitui o
 * holograma nas telas) e o histórico registra quando a foto foi tirada.
 */
export async function adicionarFoto(banco: BancoPatrimonio, numero: string, foto: FotoPreparada, quando = Date.now()): Promise<FotoBem> {
  return banco.transaction('rw', banco.bens, banco.fotos, banco.movimentacoes, async () => {
    const bem = await banco.bens.get(numero);
    if (!bem) throw new Error(`Bem ${numero} não encontrado.`);
    const total = await banco.fotos.where('numero').equals(numero).count();
    if (total >= MAX_FOTOS_POR_BEM) throw new Error(`Este bem já tem ${MAX_FOTOS_POR_BEM} fotos. Exclua alguma antes de adicionar outra.`);
    const registro: FotoBem = { numero, quando, ...foto };
    registro.id = await banco.fotos.add(registro);
    if (bem.fotoCapa === undefined) await banco.bens.update(numero, { fotoCapa: registro.id });
    await banco.movimentacoes.add({
      ...mov(bem, 'Foto', bem.sala, total ? `${total + 1}ª foto` : 'primeira foto do bem'),
      quando,
    });
    return registro;
  });
}

export async function definirCapa(banco: BancoPatrimonio, numero: string, id: number): Promise<void> {
  await banco.transaction('rw', banco.bens, banco.fotos, async () => {
    const f = await banco.fotos.get(id);
    if (!f || f.numero !== numero) throw new Error('Foto não pertence a este bem.');
    await banco.bens.update(numero, { fotoCapa: id });
  });
}

/** Exclui a foto; se era a principal, a mais recente que sobrar assume. */
export async function removerFoto(banco: BancoPatrimonio, id: number): Promise<Bem | undefined> {
  return banco.transaction('rw', banco.bens, banco.fotos, async () => {
    const f = await banco.fotos.get(id);
    if (!f) return undefined;
    await banco.fotos.delete(id);
    const bem = await banco.bens.get(f.numero);
    if (!bem) return undefined;
    if (bem.fotoCapa === id) {
      const restantes = await banco.fotos.where('numero').equals(f.numero).sortBy('quando');
      const nova = restantes.at(-1)?.id;
      await banco.bens.update(f.numero, { fotoCapa: nova });
      return { ...bem, fotoCapa: nova };
    }
    return bem;
  });
}

/** Fotos do bem, da mais recente para a mais antiga, com a principal primeiro. */
export async function fotosDoBem(banco: BancoPatrimonio, bem: Pick<Bem, 'numero' | 'fotoCapa'>): Promise<FotoBem[]> {
  const fotos = await banco.fotos.where('numero').equals(bem.numero).reverse().sortBy('quando');
  return fotos.sort((a, b) => Number(b.id === bem.fotoCapa) - Number(a.id === bem.fotoCapa));
}
