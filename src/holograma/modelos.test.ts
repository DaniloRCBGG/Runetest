import { describe, expect, it } from 'vitest';
import { enquadrar, limites, pecasDoModelo } from './modelos';
import { TIPOS_ORDEM } from '../data/tipos';

describe('modelos dos hologramas', () => {
  for (const tipo of TIPOS_ORDEM) {
    it(`${tipo}: peças válidas e enquadradas no projetor`, () => {
      const pecas = pecasDoModelo(tipo);
      expect(pecas.length).toBeGreaterThan(1);
      for (const p of pecas) for (const v of p.pos) expect(Number.isFinite(v)).toBe(true);
      const { escala, deslocamento } = enquadrar(pecas, 1.7);
      const { min, max } = limites(pecas);
      const maior = Math.max(...[0, 1, 2].map((i) => max[i] - min[i]));
      expect(maior * escala).toBeCloseTo(1.7);
      expect((min[1] + deslocamento[1]) * escala).toBeCloseTo(0); // pousa no projetor
      expect(min[1]).toBeGreaterThanOrEqual(-0.001); // nada abaixo do chão
    });
  }

  it('cadeira é mais alta que larga; mesa é mais larga que alta', () => {
    const dim = (t: Parameters<typeof pecasDoModelo>[0]) => {
      const { min, max } = limites(pecasDoModelo(t));
      return { largura: max[0] - min[0], altura: max[1] - min[1], fundo: max[2] - min[2] };
    };
    expect(dim('cadeira-giratoria').altura).toBeGreaterThan(dim('cadeira-giratoria').largura);
    expect(dim('mesa-reta').largura).toBeGreaterThan(dim('mesa-reta').altura);
    // a mesa em L ocupa as duas direções
    expect(dim('mesa-l').fundo).toBeGreaterThan(1.2);
    expect(dim('mesa-l').largura).toBeGreaterThan(1.2);
    // a circular tem largura igual à profundidade
    expect(dim('mesa-circular').largura).toBeCloseTo(dim('mesa-circular').fundo);
  });
});
