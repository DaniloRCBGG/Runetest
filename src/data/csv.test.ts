import { describe, expect, it } from 'vitest';
import { campoCsv, formatarDataHora, movimentacoesParaCsv } from './csv';
import type { Movimentacao } from './types';

describe('campoCsv', () => {
  it('deixa texto simples como está', () => expect(campoCsv('Sala 204')).toBe('Sala 204'));
  it('põe aspas quando há separador', () => expect(campoCsv('a;b')).toBe('"a;b"'));
  it('duplica aspas internas', () => expect(campoCsv('mesa "nova"')).toBe('"mesa ""nova"""'));
  it('põe aspas quando há quebra de linha', () => expect(campoCsv('a\nb')).toBe('"a\nb"'));
});

describe('movimentacoesParaCsv', () => {
  const m: Movimentacao = {
    quando: 0,
    numero: '0012345',
    chave: '12345',
    acao: 'Transferência',
    origem: 'Sala 204 – Administração',
    destino: 'Almoxarifado',
    descricao: 'Cadeira giratória com braços',
  };

  it('gera cabeçalho, BOM e CRLF, mantendo zeros à esquerda', () => {
    const csv = movimentacoesParaCsv([m, { ...m, acao: 'Avaria', destino: m.origem, observacao: 'pé quebrado; sem rodízio' }], () => '01/01/2026 10:00:00');
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv.slice(1).split('\r\n')).toEqual([
      'data_hora;numero;acao;origem;destino;descricao;observacao',
      '01/01/2026 10:00:00;0012345;Transferência;Sala 204 – Administração;Almoxarifado;Cadeira giratória com braços;',
      '01/01/2026 10:00:00;0012345;Avaria;Sala 204 – Administração;Sala 204 – Administração;Cadeira giratória com braços;"pé quebrado; sem rodízio"',
      '',
    ]);
  });

  it('só cabeçalho quando não há movimentações', () => {
    expect(movimentacoesParaCsv([])).toBe('﻿data_hora;numero;acao;origem;destino;descricao;observacao\r\n');
  });
});

describe('formatarDataHora', () => {
  it('dd/mm/aaaa hh:mm:ss sem vírgula', () => {
    expect(formatarDataHora(new Date(2026, 0, 5, 9, 7, 3).getTime())).toBe('05/01/2026 09:07:03');
  });
});
