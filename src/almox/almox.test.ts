import { describe, expect, it } from 'vitest';
import { entrar, sair, situacao, proximoNumero, proximoCodigoMaterial, proximosTombamentos, EstoqueInsuficiente } from './estoque';
import { validarCnpj, formatarCnpj, completarCnpj, soDigitos } from './cnpj';
import { reais, lerReais, paraCampo } from './dinheiro';

describe('estoque: custo médio ponderado', () => {
  it('primeira entrada define o custo médio', () => {
    expect(entrar({ saldo: 0, custoMedio: 0 }, 10, 2490)).toEqual({ saldo: 10, custoMedio: 2490 });
  });
  it('nova compra pondera pelo saldo', () => {
    // 100 × 24,90 + 50 × 27,00 = 3840,00 / 150 = 25,60
    expect(entrar({ saldo: 100, custoMedio: 2490 }, 50, 2700)).toEqual({ saldo: 150, custoMedio: 2560 });
  });
  it('arredonda para o centavo', () => {
    expect(entrar({ saldo: 2, custoMedio: 100 }, 1, 101).custoMedio).toBe(100);
  });
  it('saída mantém o custo médio e reduz o saldo', () => {
    expect(sair({ saldo: 150, custoMedio: 2560 }, 40)).toEqual({ saldo: 110, custoMedio: 2560 });
  });
  it('saída maior que o saldo é recusada', () => {
    expect(() => sair({ saldo: 3, custoMedio: 1 }, 4)).toThrow(EstoqueInsuficiente);
  });
  it('quantidades inválidas são recusadas', () => {
    expect(() => sair({ saldo: 3, custoMedio: 1 }, 0)).toThrow();
    expect(() => entrar({ saldo: 3, custoMedio: 1 }, 1.5, 10)).toThrow();
    expect(() => entrar({ saldo: 3, custoMedio: 1 }, 1, -1)).toThrow();
  });
  it('situação em relação ao mínimo', () => {
    expect(situacao(0, 10)).toBe('zerado');
    expect(situacao(9, 10)).toBe('baixo');
    expect(situacao(10, 10)).toBe('ok');
  });
});

describe('numeração', () => {
  it('documentos sequenciais por ano', () => {
    expect(proximoNumero('GR', 2026, [])).toBe('GR-2026-0001');
    expect(proximoNumero('GR', 2026, ['GR-2026-0001', 'GR-2026-0009', 'GR-2025-0050', 'ENT-2026-0100'])).toBe('GR-2026-0010');
  });
  it('código de material', () => {
    expect(proximoCodigoMaterial(['MAT-0001', 'MAT-0007', 'X'])).toBe('MAT-0008');
  });
  it('tombamentos continuam a série', () => {
    expect(proximosTombamentos(['0012345', '0014013'], 2)).toEqual(['0015001', '0015002']);
    expect(proximosTombamentos(['0015001', '0015004', '0016000', '15005'], 1)).toEqual(['0015005']);
  });
});

describe('CNPJ', () => {
  it('valida dígitos verificadores', () => {
    expect(validarCnpj('11.222.333/0001-81')).toBe(true);
    expect(validarCnpj('11.222.333/0001-82')).toBe(false);
    expect(validarCnpj('11111111111111')).toBe(false);
    expect(validarCnpj('1122233300018')).toBe(false);
  });
  it('completa e formata', () => {
    expect(completarCnpj('112223330001')).toBe('11222333000181');
    expect(formatarCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatarCnpj('112223')).toBe('11.222.3');
    expect(soDigitos('11.222.333/0001-81')).toBe('11222333000181');
  });
});

describe('dinheiro', () => {
  it('formata e lê reais', () => {
    expect(reais(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56');
    expect(lerReais('1.234,56')).toBe(123456);
    expect(lerReais('R$ 24,9')).toBe(2490);
    expect(lerReais('10')).toBe(1000);
    expect(lerReais('abc')).toBeNaN();
    expect(paraCampo(2490)).toBe('24,90');
  });
});
