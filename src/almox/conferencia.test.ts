import { describe, expect, it } from 'vitest';
import { avaliarLeitura, conferenciaValida, faltamConferir } from './conferencia';
import { BENS_INICIAIS } from '../data/seed';

const bem = (n: string) => BENS_INICIAIS.find((b) => b.numero === n)!;
const noDespacho = [bem('0012351'), bem('0013007')];

describe('avaliarLeitura', () => {
  it('confere bem do despacho, inclusive sem zeros ou com zero do ITF', () => {
    expect(avaliarLeitura(['0012351'], noDespacho, new Set(), BENS_INICIAIS)).toMatchObject({ tipo: 'confere', bem: { numero: '0012351' } });
    expect(avaliarLeitura(['12351'], noDespacho, new Set(), BENS_INICIAIS)).toMatchObject({ tipo: 'confere', bem: { numero: '0012351' } });
    expect(avaliarLeitura(['00013007'], noDespacho, new Set(), BENS_INICIAIS)).toMatchObject({ tipo: 'confere', bem: { numero: '0013007' } });
  });
  it('entre vários números lidos, vale o que é do despacho', () => {
    // Code 39 com dígito verificador: o leitor devolve "0013007X" e "0013007"
    expect(avaliarLeitura(['0013007X', '0013007'], noDespacho, new Set(), BENS_INICIAIS)).toMatchObject({ tipo: 'confere', lido: '0013007' });
  });
  it('avisa quando já foi conferido', () => {
    expect(avaliarLeitura(['0012351'], noDespacho, new Set(['0012351']), BENS_INICIAIS)).toMatchObject({ tipo: 'repetido' });
  });
  it('bem cadastrado fora do despacho', () => {
    expect(avaliarLeitura(['0012345'], noDespacho, new Set(), BENS_INICIAIS)).toMatchObject({ tipo: 'fora', bem: { numero: '0012345' } });
  });
  it('número desconhecido e leitura vazia', () => {
    expect(avaliarLeitura(['0099999'], noDespacho, new Set(), BENS_INICIAIS)).toEqual({ tipo: 'desconhecido', lido: '0099999' });
    expect(avaliarLeitura([' '], noDespacho, new Set(), BENS_INICIAIS)).toBeNull();
  });
});

describe('faltamConferir e conferenciaValida', () => {
  it('lista o que falta', () => {
    expect(faltamConferir(['a', 'b'], { a: { quando: 1, via: 'leitura', lido: 'a' } })).toEqual(['b']);
  });
  it('a conferência precisa ser do mesmo número', () => {
    expect(conferenciaValida('0012351', { quando: 1, via: 'leitura', lido: '12351' })).toBe(true);
    expect(conferenciaValida('0012351', { quando: 1, via: 'leitura', lido: '0012345' })).toBe(false);
    expect(conferenciaValida('0012351', undefined)).toBe(false);
  });
});
