import { describe, expect, it } from 'vitest';
import { filtrarPorNumero } from './filtro';

const movs = [{ numero: '0012345' }, { numero: '0012346' }, { numero: '0013001' }, { numero: 'PAT-77' }];
const nums = (f: string) => filtrarPorNumero(movs, f).map((m) => m.numero);

describe('filtrarPorNumero', () => {
  it('sem filtro devolve tudo', () => expect(nums('  ')).toHaveLength(4));
  it('número completo com zeros', () => expect(nums('0012345')).toEqual(['0012345']));
  it('sem zeros à esquerda', () => expect(nums('12345')).toEqual(['0012345']));
  it('parte do número', () => expect(nums('1234')).toEqual(['0012345', '0012346']));
  it('com zero extra (ITF)', () => expect(nums('00013001')).toEqual(['0013001']));
  it('códigos com letras', () => expect(nums('pat77')).toEqual(['PAT-77']));
  it('nada encontrado', () => expect(nums('999')).toEqual([]));
});
