import { describe, expect, it } from 'vitest';
import { contarPorGrupo, filtrarInventario, semAcento } from './inventario';
import { BENS_INICIAIS } from './seed';
import { TIPOS } from './tipos';

const nums = (busca: string, grupo?: Parameters<typeof filtrarInventario>[1]['grupo']) =>
  filtrarInventario(BENS_INICIAIS, { busca, grupo }).map((b) => b.numero);

describe('inventário de teste', () => {
  it('tem cadeiras, mesas (reta, em L, circular) e resmas', () => {
    const tipos = new Set(BENS_INICIAIS.map((b) => b.tipo));
    for (const t of ['cadeira-giratoria', 'cadeira-fixa', 'mesa-reta', 'mesa-l', 'mesa-circular', 'resma'] as const)
      expect(tipos.has(t)).toBe(true);
  });
  it('números únicos e tipos conhecidos', () => {
    expect(new Set(BENS_INICIAIS.map((b) => b.numero)).size).toBe(BENS_INICIAIS.length);
    for (const b of BENS_INICIAIS) expect(TIPOS[b.tipo]).toBeDefined();
  });
});

describe('filtrarInventario', () => {
  it('sem busca nem grupo devolve tudo', () => expect(nums('')).toHaveLength(BENS_INICIAIS.length));
  it('por grupo', () => {
    expect(nums('', 'mesas')).toEqual(['0013001', '0013002', '0013003', '0013004', '0013005', '0013006', '0013007']);
    expect(nums('', 'resmas')).toHaveLength(4);
  });
  it('por número, com ou sem zeros à esquerda', () => {
    expect(nums('0012345')).toEqual(['0012345']);
    expect(nums('12345')).toEqual(['0012345']);
    expect(nums('1300')).toHaveLength(7);
  });
  it('por descrição ignorando acentos e maiúsculas', () => {
    expect(nums('GIRATORIA')).toEqual(nums('giratória'));
    expect(nums('giratória')).toHaveLength(5);
  });
  it('várias palavras precisam aparecer (descrição + sala)', () => {
    expect(nums('circular diretoria')).toEqual(['0013005']);
  });
  it('pelo nome do tipo', () => expect(nums('mesa em l')).toEqual(['0013003', '0013004']));
  it('grupo e busca juntos', () => expect(nums('almoxarifado', 'resmas')).toHaveLength(3));
  it('nada encontrado', () => expect(nums('projetor')).toEqual([]));
});

describe('contarPorGrupo', () => {
  it('conta cada grupo', () => {
    expect(contarPorGrupo(BENS_INICIAIS)).toEqual({ cadeiras: 7, mesas: 7, resmas: 4, outros: 0 });
  });
});

describe('semAcento', () => {
  it('remove acentos e cedilha', () => expect(semAcento('Ação Ótima Ç')).toBe('acao otima c'));
});
