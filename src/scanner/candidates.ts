/** Uma leitura de um decodificador em um quadro. */
export interface Leitura {
  texto: string;
  decodificador: string;
}

/** Número candidato: um texto e todos os decodificadores que o leram. */
export interface Candidato {
  texto: string;
  decodificadores: string[];
  /** Quantas vezes foi lido, somando quadros e decodificadores. */
  vezes: number;
}

/** Tira espaços nas pontas e caracteres de controle que alguns decodificadores devolvem. */
export function limparTexto(texto: string): string {
  // eslint-disable-next-line no-control-regex
  return texto.replace(/[\u0000-\u001f\u007f]/g, '').trim();
}

/**
 * Agrupa leituras pelo texto exato. Textos diferentes viram candidatos
 * diferentes, mesmo que apontem para o mesmo bem: quem decide qual confere
 * com o número impresso é o funcionário.
 *
 * Ordem: mais decodificadores distintos primeiro, depois mais leituras,
 * depois quem apareceu antes.
 */
export function agruparLeituras(leituras: Iterable<Leitura>): Candidato[] {
  const grupos = new Map<string, { decs: Set<string>; vezes: number; ordem: number }>();
  for (const l of leituras) {
    const texto = limparTexto(l.texto);
    if (!texto) continue;
    let g = grupos.get(texto);
    if (!g) {
      g = { decs: new Set(), vezes: 0, ordem: grupos.size };
      grupos.set(texto, g);
    }
    g.decs.add(l.decodificador);
    g.vezes++;
  }
  return [...grupos.entries()]
    .sort(
      ([, a], [, b]) => b.decs.size - a.decs.size || b.vezes - a.vezes || a.ordem - b.ordem,
    )
    .map(([texto, g]) => ({ texto, decodificadores: [...g.decs], vezes: g.vezes }));
}

/**
 * Janela de leitura: depois da primeira leitura, continua juntando por
 * `janelaMs` e então encerra. Assim cada decodificador tem chance de ler
 * e o funcionário não precisa ler a etiqueta várias vezes.
 */
export class JanelaDeLeitura {
  private leituras: Leitura[] = [];
  private inicio: number | null = null;

  constructor(readonly janelaMs = 800) {}

  /** Registra as leituras de um quadro. Retorna true se foi a primeira leitura da janela. */
  adicionar(leituras: readonly Leitura[], agora: number): boolean {
    const validas = leituras.filter((l) => limparTexto(l.texto));
    if (!validas.length) return false;
    this.leituras.push(...validas);
    if (this.inicio === null) {
      this.inicio = agora;
      return true;
    }
    return false;
  }

  get comecou(): boolean {
    return this.inicio !== null;
  }

  encerrada(agora: number): boolean {
    return this.inicio !== null && agora - this.inicio >= this.janelaMs;
  }

  candidatos(): Candidato[] {
    return agruparLeituras(this.leituras);
  }
}
