import { describe, expect, it } from 'vitest';
import { escalaMaxima, recorteDaMira } from './frame';

describe('recorteDaMira', () => {
  const mira = { esquerda: 0.1, direita: 0.1, topo: 0.4, base: 0.4 };

  it('sem corte do vídeo, recorta a faixa da mira com folga', () => {
    // vídeo e tela com a mesma proporção: só escala
    const r = recorteDaMira(1000, 750, 400, 300, mira, 0.5);
    // faixa da mira na tela: y 120..180 (60 px), folga 30 px de cada lado -> 90..210
    expect(r).toEqual({ x: 0, y: 225, largura: 1000, altura: 300 });
  });

  it('vídeo retrato numa caixa 4:3 (cover corta em cima e embaixo)', () => {
    // vídeo 1080x1920 numa tela 400x300: s = 400/1080, altura exibida 711, oy = -205.5
    const r = recorteDaMira(1080, 1920, 400, 300, mira, 0);
    expect(r.x).toBe(0);
    expect(r.largura).toBe(1080);
    // tela y 120..180 -> vídeo (120+205.5)/s .. (180+205.5)/s
    expect(r.y).toBe(Math.round((120 + 205.5) / (400 / 1080)));
    expect(r.altura).toBe(Math.round(60 / (400 / 1080)));
  });

  it('vídeo largo numa caixa estreita (cover corta nas laterais)', () => {
    const r = recorteDaMira(1920, 1080, 300, 300, mira, 0);
    const s = 300 / 1080;
    const ox = (300 - 1920 * s) / 2;
    expect(r.x).toBe(Math.round(-ox / s));
    expect(r.largura).toBe(Math.round(300 / s));
    expect(r.x + r.largura).toBeLessThanOrEqual(1920);
  });

  it('não sai do vídeo com folga grande', () => {
    const r = recorteDaMira(1000, 750, 400, 300, mira, 10);
    expect(r).toEqual({ x: 0, y: 0, largura: 1000, altura: 750 });
  });
});

describe('escalaMaxima', () => {
  it('reduz pelo lado maior', () => expect(escalaMaxima(4000, 3000, 1600)).toEqual({ largura: 1600, altura: 1200 }));
  it('não amplia', () => expect(escalaMaxima(800, 200, 1600)).toEqual({ largura: 800, altura: 200 }));
});
