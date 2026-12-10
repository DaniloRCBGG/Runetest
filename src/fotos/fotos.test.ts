import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { BancoPatrimonio, redefinirDemonstracao } from '../data/db';
import { adicionarFoto, definirCapa, fotosDoBem, MAX_FOTOS_POR_BEM, removerFoto, type FotoPreparada } from './fotos';
import { tamanhoAjustado } from './imagem';

let n = 0;
const abertos: BancoPatrimonio[] = [];
function novoBanco() {
  const b = new BancoPatrimonio(`fotos-${n++}`);
  abertos.push(b);
  return b;
}
afterEach(async () => {
  for (const b of abertos.splice(0)) await b.delete();
});

const foto = (marca = 'x'): FotoPreparada => ({
  imagem: new Blob([`grande-${marca}`], { type: 'image/jpeg' }),
  miniatura: new Blob([`mini-${marca}`], { type: 'image/jpeg' }),
  largura: 1600,
  altura: 1200,
});

describe('fotos dos bens', () => {
  it('a primeira foto vira a principal e o histórico registra', async () => {
    const b = novoBanco();
    const f = await adicionarFoto(b, '0012345', foto('a'), 1000);
    expect((await b.bens.get('0012345'))?.fotoCapa).toBe(f.id);
    const guardada = await b.fotos.get(f.id!);
    expect(await guardada!.miniatura.text()).toBe('mini-a');
    const movs = await b.movimentacoes.where('numero').equals('0012345').toArray();
    expect(movs).toHaveLength(1);
    expect(movs[0]).toMatchObject({ acao: 'Foto', observacao: 'primeira foto do bem' });

    const g = await adicionarFoto(b, '0012345', foto('b'), 2000);
    expect((await b.bens.get('0012345'))?.fotoCapa).toBe(f.id); // continua a primeira
    expect((await fotosDoBem(b, { numero: '0012345', fotoCapa: f.id })).map((x) => x.id)).toEqual([f.id, g.id]);
    expect((await fotosDoBem(b, { numero: '0012345', fotoCapa: g.id })).map((x) => x.id)).toEqual([g.id, f.id]);
  });

  it('troca a principal só para foto do mesmo bem', async () => {
    const b = novoBanco();
    await adicionarFoto(b, '0012345', foto());
    const g = await adicionarFoto(b, '0012345', foto());
    const outra = await adicionarFoto(b, '0012346', foto());
    await definirCapa(b, '0012345', g.id!);
    expect((await b.bens.get('0012345'))?.fotoCapa).toBe(g.id);
    await expect(definirCapa(b, '0012345', outra.id!)).rejects.toThrow(/não pertence/);
  });

  it('excluir a principal passa para a mais recente; sem fotos volta ao holograma', async () => {
    const b = novoBanco();
    const f = await adicionarFoto(b, '0012345', foto(), 1000);
    const g = await adicionarFoto(b, '0012345', foto(), 3000);
    const h = await adicionarFoto(b, '0012345', foto(), 2000);
    expect((await removerFoto(b, f.id!))?.fotoCapa).toBe(g.id);
    expect((await b.bens.get('0012345'))?.fotoCapa).toBe(g.id);
    await removerFoto(b, h.id!); // não era a principal
    expect((await b.bens.get('0012345'))?.fotoCapa).toBe(g.id);
    await removerFoto(b, g.id!);
    const bem = await b.bens.get('0012345');
    expect(bem?.fotoCapa).toBeUndefined();
    expect(await b.fotos.count()).toBe(0);
  });

  it('recusa bem inexistente e o excesso de fotos, sem gravar nada', async () => {
    const b = novoBanco();
    await expect(adicionarFoto(b, '9999999', foto())).rejects.toThrow(/não encontrado/);
    for (let i = 0; i < MAX_FOTOS_POR_BEM; i++) await adicionarFoto(b, '0012345', foto());
    const movs = await b.movimentacoes.count();
    await expect(adicionarFoto(b, '0012345', foto())).rejects.toThrow(/já tem/);
    expect(await b.fotos.count()).toBe(MAX_FOTOS_POR_BEM);
    expect(await b.movimentacoes.count()).toBe(movs);
  });

  it('redefinir a demonstração apaga as fotos', async () => {
    const b = novoBanco();
    await adicionarFoto(b, '0012345', foto());
    await redefinirDemonstracao(b);
    expect(await b.fotos.count()).toBe(0);
    expect((await b.bens.get('0012345'))?.fotoCapa).toBeUndefined();
  });
});

describe('redução da foto', () => {
  it('mantém a proporção e não amplia', () => {
    expect(tamanhoAjustado(4000, 3000, 1600)).toEqual({ largura: 1600, altura: 1200 });
    expect(tamanhoAjustado(3000, 4000, 1600)).toEqual({ largura: 1200, altura: 1600 });
    expect(tamanhoAjustado(800, 600, 1600)).toEqual({ largura: 800, altura: 600 });
    expect(tamanhoAjustado(4001, 1, 360)).toEqual({ largura: 360, altura: 1 });
  });
});
