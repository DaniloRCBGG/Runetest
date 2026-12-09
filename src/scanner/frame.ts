export interface Retangulo {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

/** Mira em frações do quadro exibido (deve bater com o CSS de .mira). */
export const MIRA = { esquerda: 0.08, direita: 0.08, topo: 0.36, base: 0.36 } as const;

/**
 * Converte a mira (desenhada sobre o vídeo com object-fit: cover) para pixels
 * do vídeo. O recorte usa toda a largura visível e estica a altura da mira
 * por `folga` de cada lado: as margens brancas do código (zona de silêncio)
 * precisam entrar no recorte, mesmo com a etiqueta encostando na mira.
 */
export function recorteDaMira(
  videoL: number,
  videoA: number,
  telaL: number,
  telaA: number,
  mira: { esquerda: number; direita: number; topo: number; base: number } = MIRA,
  folga = 0.3,
): Retangulo {
  const s = Math.max(telaL / videoL, telaA / videoA);
  const ox = (telaL - videoL * s) / 2;
  const oy = (telaA - videoA * s) / 2;
  const paraVideoX = (x: number) => (x - ox) / s;
  const paraVideoY = (y: number) => (y - oy) / s;

  const y0Tela = telaA * mira.topo;
  const y1Tela = telaA * (1 - mira.base);
  const extra = (y1Tela - y0Tela) * folga;

  const x0 = Math.max(0, paraVideoX(0));
  const x1 = Math.min(videoL, paraVideoX(telaL));
  const y0 = Math.max(0, paraVideoY(y0Tela - extra));
  const y1 = Math.min(videoA, paraVideoY(y1Tela + extra));
  return {
    x: Math.round(x0),
    y: Math.round(y0),
    largura: Math.round(x1 - x0),
    altura: Math.round(y1 - y0),
  };
}

/** Tamanho de saída limitado a `max` no lado maior, sem ampliar. */
export function escalaMaxima(largura: number, altura: number, max: number): { largura: number; altura: number } {
  const k = Math.min(1, max / Math.max(largura, altura));
  return { largura: Math.max(1, Math.round(largura * k)), altura: Math.max(1, Math.round(altura * k)) };
}
