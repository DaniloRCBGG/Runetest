import { describe, expect, it } from 'vitest';
import { chaveTombamento, encontrarBem } from './lookup';

describe('chaveTombamento', () => {
  it('remove zeros à esquerda de números', () => {
    expect(chaveTombamento('0012345')).toBe('12345');
    expect(chaveTombamento('00012345')).toBe('12345');
    expect(chaveTombamento('12345')).toBe('12345');
  });
  it('mantém um zero quando o número é só zeros', () => {
    expect(chaveTombamento('0000')).toBe('0');
  });
  it('ignora espaços, hífens e pontos', () => {
    expect(chaveTombamento(' 001.234-5 ')).toBe('12345');
  });
  it('não remove zeros de códigos com letras', () => {
    expect(chaveTombamento('pat-0012')).toBe('PAT0012');
  });
  it('retorna vazio para texto sem letras nem dígitos', () => {
    expect(chaveTombamento(' -*- ')).toBe('');
  });
});

describe('encontrarBem', () => {
  const bens = [{ numero: '0012345' }, { numero: '0012346' }, { numero: 'PAT-77' }];

  it('acha pelo número exato', () => {
    expect(encontrarBem(bens, '0012345')?.numero).toBe('0012345');
  });
  it('acha sem os zeros à esquerda', () => {
    expect(encontrarBem(bens, '12345')?.numero).toBe('0012345');
  });
  it('acha com zero extra (ITF com quantidade par de dígitos)', () => {
    expect(encontrarBem(bens, '00012346')?.numero).toBe('0012346');
  });
  it('acha com espaços em volta', () => {
    expect(encontrarBem(bens, ' 0012345 ')?.numero).toBe('0012345');
  });
  it('acha códigos com letras ignorando separador e caixa', () => {
    expect(encontrarBem(bens, 'pat77')?.numero).toBe('PAT-77');
  });
  it('não confunde números diferentes', () => {
    expect(encontrarBem(bens, '0012347')).toBeUndefined();
    expect(encontrarBem(bens, '123450')).toBeUndefined();
    expect(encontrarBem(bens, '001234')).toBeUndefined();
  });
  it('não encontra nada com texto vazio ou só zeros', () => {
    expect(encontrarBem(bens, '')).toBeUndefined();
    expect(encontrarBem(bens, '   ')).toBeUndefined();
    expect(encontrarBem(bens, '000')).toBeUndefined();
  });
  it('prefere igualdade exata quando dois números têm a mesma chave', () => {
    const ambos = [{ numero: '012' }, { numero: '12' }];
    expect(encontrarBem(ambos, '12')?.numero).toBe('12');
    expect(encontrarBem(ambos, '012')?.numero).toBe('012');
  });
});
