import { describe, expect, it } from 'vitest';
import { JanelaDeLeitura, agruparLeituras, limparTexto } from './candidates';

describe('agruparLeituras', () => {
  it('junta o mesmo texto lido por vários decodificadores', () => {
    const c = agruparLeituras([
      { texto: '0012345', decodificador: 'Code 39' },
      { texto: '0012345', decodificador: 'Leitor nativo (code_39)' },
      { texto: '0012345', decodificador: 'Code 39' },
    ]);
    expect(c).toEqual([
      { texto: '0012345', decodificadores: ['Code 39', 'Leitor nativo (code_39)'], vezes: 3 },
    ]);
  });

  it('mantém textos diferentes como candidatos separados', () => {
    const c = agruparLeituras([
      { texto: '0012345F', decodificador: 'Code 39' },
      { texto: '0012345', decodificador: 'Code 39 c/ dígito verificador' },
    ]);
    expect(c.map((x) => x.texto).sort()).toEqual(['0012345', '0012345F']);
  });

  it('ordena por número de decodificadores, depois por leituras, depois por chegada', () => {
    const c = agruparLeituras([
      { texto: 'C', decodificador: 'A' },
      { texto: 'B', decodificador: 'A' },
      { texto: 'B', decodificador: 'A' },
      { texto: 'A', decodificador: 'A' },
      { texto: 'A', decodificador: 'B' },
      { texto: 'D', decodificador: 'A' },
    ]);
    expect(c.map((x) => x.texto)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('ignora espaços nas pontas, controles e leituras vazias', () => {
    const c = agruparLeituras([
      { texto: ' 0012345\n', decodificador: 'X' },
      { texto: '0012345', decodificador: 'Y' },
      { texto: '   ', decodificador: 'Z' },
    ]);
    expect(c).toHaveLength(1);
    expect(c[0].decodificadores).toEqual(['X', 'Y']);
  });

  it('devolve lista vazia sem leituras', () => {
    expect(agruparLeituras([])).toEqual([]);
  });
});

describe('limparTexto', () => {
  it('remove caracteres de controle (GS1, quebras de linha)', () => {
    expect(limparTexto('\u001d0012345\r\n')).toBe('0012345');
  });
});

describe('JanelaDeLeitura', () => {
  it('só começa na primeira leitura válida', () => {
    const j = new JanelaDeLeitura(800);
    expect(j.adicionar([], 0)).toBe(false);
    expect(j.comecou).toBe(false);
    expect(j.encerrada(10_000)).toBe(false);
    expect(j.adicionar([{ texto: '1', decodificador: 'A' }], 100)).toBe(true);
    expect(j.adicionar([{ texto: '1', decodificador: 'B' }], 200)).toBe(false);
  });

  it('encerra 800 ms depois da primeira leitura e junta tudo', () => {
    const j = new JanelaDeLeitura(800);
    j.adicionar([{ texto: '1', decodificador: 'A' }], 1000);
    j.adicionar([{ texto: '2', decodificador: 'B' }], 1500);
    expect(j.encerrada(1799)).toBe(false);
    expect(j.encerrada(1800)).toBe(true);
    expect(j.candidatos().map((c) => c.texto)).toEqual(['1', '2']);
  });
});
