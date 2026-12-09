import type { Tipo } from '../data/types';

/**
 * Modelos dos hologramas, descritos como dados puros (em metros, y para cima):
 * cada móvel é uma lista de peças simples. O componente 3D transforma cada
 * peça em geometria do three.js; aqui fica só a "planta", fácil de testar.
 */
export type Vec3 = readonly [number, number, number];

export type Peca =
  | { forma: 'caixa'; tam: Vec3; pos: Vec3; rot?: Vec3 }
  | { forma: 'cilindro'; raioTopo: number; raioBase: number; altura: number; pos: Vec3; rot?: Vec3; lados?: number }
  | { forma: 'esfera'; raio: number; pos: Vec3 };

const caixa = (tam: Vec3, pos: Vec3, rot?: Vec3): Peca => ({ forma: 'caixa', tam, pos, rot });
const cil = (raio: number, altura: number, pos: Vec3, rot?: Vec3, lados?: number): Peca => ({
  forma: 'cilindro',
  raioTopo: raio,
  raioBase: raio,
  altura,
  pos,
  rot,
  lados,
});

function cadeiraGiratoria(): Peca[] {
  const p: Peca[] = [];
  // Base em estrela com 5 braços e rodízios
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5;
    const r = 0.17;
    p.push(caixa([0.34, 0.035, 0.05], [Math.cos(a) * r, 0.085, -Math.sin(a) * r], [0, a, 0]));
    p.push({ forma: 'esfera', raio: 0.032, pos: [Math.cos(a) * 0.33, 0.035, -Math.sin(a) * 0.33] });
  }
  p.push(cil(0.055, 0.07, [0, 0.1, 0]));
  p.push(cil(0.026, 0.3, [0, 0.27, 0])); // pistão
  p.push(caixa([0.5, 0.08, 0.48], [0, 0.46, 0.02])); // assento
  p.push(caixa([0.05, 0.3, 0.035], [0, 0.6, -0.24])); // haste do encosto
  p.push(caixa([0.46, 0.52, 0.06], [0, 0.88, -0.27], [-0.12, 0, 0])); // encosto
  for (const x of [-0.27, 0.27]) {
    p.push(caixa([0.035, 0.2, 0.035], [x, 0.58, 0.04])); // apoio do braço
    p.push(caixa([0.07, 0.03, 0.28], [x, 0.69, 0.04])); // braço
  }
  return p;
}

function cadeiraFixa(): Peca[] {
  const p: Peca[] = [];
  for (const x of [-0.2, 0.2]) {
    p.push(cil(0.017, 0.46, [x, 0.23, 0.19])); // pernas da frente
    p.push(cil(0.017, 0.88, [x, 0.44, -0.2], [-0.06, 0, 0])); // pernas de trás até o encosto
  }
  p.push(caixa([0.46, 0.06, 0.44], [0, 0.48, 0])); // assento
  p.push(caixa([0.44, 0.26, 0.035], [0, 0.76, -0.22], [-0.06, 0, 0])); // encosto
  p.push(caixa([0.4, 0.025, 0.025], [0, 0.18, 0.19])); // travessa
  p.push(caixa([0.4, 0.025, 0.025], [0, 0.18, -0.2]));
  return p;
}

function mesaReta(): Peca[] {
  return [
    caixa([1.4, 0.04, 0.7], [0, 0.74, 0]), // tampo
    caixa([0.04, 0.7, 0.62], [-0.66, 0.36, 0]), // painel lateral
    caixa([0.04, 0.7, 0.62], [0.66, 0.36, 0]),
    caixa([1.28, 0.3, 0.02], [0, 0.55, -0.28]), // painel frontal
    caixa([0.4, 0.5, 0.55], [0.42, 0.42, 0.02]), // gaveteiro
    caixa([0.36, 0.008, 0.01], [0.42, 0.55, 0.3]),
    caixa([0.36, 0.008, 0.01], [0.42, 0.38, 0.3]),
  ];
}

function mesaL(): Peca[] {
  // Tampo principal ao longo de x e retorno ao longo de z, formando o L.
  return [
    caixa([1.6, 0.04, 0.7], [0, 0.74, 0]),
    caixa([0.7, 0.04, 0.9], [0.45, 0.74, 0.8]),
    caixa([0.04, 0.7, 0.62], [-0.76, 0.36, 0]),
    caixa([0.62, 0.7, 0.04], [0.45, 0.36, 1.21]),
    cil(0.03, 0.72, [0.76, 0.36, -0.31]), // coluna do canto
    caixa([1.4, 0.28, 0.02], [-0.05, 0.56, -0.33]),
    caixa([0.02, 0.28, 0.85], [0.78, 0.56, 0.65]),
  ];
}

function mesaCircular(): Peca[] {
  const p: Peca[] = [
    cil(0.6, 0.04, [0, 0.74, 0], undefined, 56), // tampo
    cil(0.62, 0.012, [0, 0.715, 0], undefined, 56), // borda
    cil(0.05, 0.66, [0, 0.39, 0]), // coluna
    cil(0.12, 0.05, [0, 0.69, 0]),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    p.push(caixa([0.36, 0.035, 0.07], [Math.cos(a) * 0.17, 0.04, -Math.sin(a) * 0.17], [0, a, 0])); // pés em cruz
  }
  return p;
}

function resma(): Peca[] {
  // Pilha de resmas levemente desalinhadas, cada uma com a cinta da embalagem.
  const p: Peca[] = [];
  const giros = [0.04, -0.06, 0.02, -0.03, 0.07];
  giros.forEach((g, i) => {
    const y = 0.03 + i * 0.062;
    p.push(caixa([0.297, 0.058, 0.21], [0, y, 0], [0, g, 0]));
    p.push(caixa([0.299, 0.06, 0.05], [0, y, 0], [0, g, 0]));
  });
  // Folha solta no topo
  p.push(caixa([0.297, 0.004, 0.21], [0.03, 0.34, 0.02], [0, 0.35, 0]));
  return p;
}

function toner(): Peca[] {
  // Cartucho de toner: corpo alongado, alça e tampa da saída do pó.
  return [
    caixa([0.62, 0.16, 0.18], [0, 0.1, 0]),
    caixa([0.6, 0.1, 0.12], [0, 0.22, -0.02]), // reservatório do pó
    caixa([0.2, 0.05, 0.03], [0.12, 0.2, 0.08]),
    caixa([0.03, 0.05, 0.03], [0.03, 0.17, 0.08]),
    caixa([0.03, 0.05, 0.03], [0.21, 0.17, 0.08]),
    caixa([0.66, 0.03, 0.05], [0, 0.03, 0.08]),
    caixa([0.04, 0.12, 0.14], [-0.33, 0.12, 0]),
    caixa([0.04, 0.12, 0.14], [0.33, 0.12, 0]),
  ];
}

function caixaPapelao(): Peca[] {
  // Duas caixas empilhadas com abas e fita.
  return [
    caixa([0.5, 0.32, 0.36], [0, 0.16, 0]),
    caixa([0.505, 0.012, 0.06], [0, 0.32, 0]),
    caixa([0.5, 0.01, 0.17], [0, 0.33, 0.1], [0.12, 0, 0]),
    caixa([0.36, 0.24, 0.3], [0.04, 0.45, -0.02], [0, 0.25, 0]),
    caixa([0.365, 0.01, 0.05], [0.04, 0.57, -0.02], [0, 0.25, 0]),
  ];
}

function outro(): Peca[] {
  return [caixa([0.5, 0.5, 0.5], [0, 0.25, 0]), caixa([0.3, 0.3, 0.3], [0, 0.25, 0], [0.6, 0.6, 0])];
}

const MODELOS: Record<Tipo, () => Peca[]> = {
  'cadeira-giratoria': cadeiraGiratoria,
  'cadeira-fixa': cadeiraFixa,
  'mesa-reta': mesaReta,
  'mesa-l': mesaL,
  'mesa-circular': mesaCircular,
  resma,
  toner,
  caixa: caixaPapelao,
  outro,
};

export function pecasDoModelo(tipo: Tipo): Peca[] {
  return (MODELOS[tipo] ?? outro)();
}

/** Caixa envolvente aproximada (sem considerar rotação), para enquadrar o modelo. */
export function limites(pecas: readonly Peca[]): { min: Vec3; max: Vec3 } {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of pecas) {
    const meio: Vec3 =
      p.forma === 'caixa'
        ? [p.tam[0] / 2, p.tam[1] / 2, p.tam[2] / 2]
        : p.forma === 'cilindro'
          ? [Math.max(p.raioTopo, p.raioBase), p.altura / 2, Math.max(p.raioTopo, p.raioBase)]
          : [p.raio, p.raio, p.raio];
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p.pos[i] - meio[i]);
      max[i] = Math.max(max[i], p.pos[i] + meio[i]);
    }
  }
  return { min: min as unknown as Vec3, max: max as unknown as Vec3 };
}

/** Escala e deslocamento para o modelo caber em `alvo` e pousar no projetor (y = 0). */
export function enquadrar(pecas: readonly Peca[], alvo = 1.7): { escala: number; deslocamento: Vec3 } {
  const { min, max } = limites(pecas);
  const maior = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const escala = alvo / maior;
  return {
    escala,
    deslocamento: [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2],
  };
}
