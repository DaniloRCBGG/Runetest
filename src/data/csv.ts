import type { Movimentacao } from './types';

const CABECALHO = ['data_hora', 'numero', 'acao', 'origem', 'destino', 'descricao', 'observacao'];

/** Escapa um campo CSV: aspas em volta quando há separador, aspas ou quebra de linha. */
export function campoCsv(valor: string, sep = ';'): string {
  return /["\r\n]/.test(valor) || valor.includes(sep) ? `"${valor.replace(/"/g, '""')}"` : valor;
}

/** dd/mm/aaaa hh:mm:ss no fuso do aparelho (sem vírgula, que confunde planilhas). */
export function formatarDataHora(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * CSV para abrir no Excel/LibreOffice em português: separador ";",
 * BOM UTF-8 (acentos corretos) e quebras de linha CRLF.
 */
export function movimentacoesParaCsv(
  movs: readonly Movimentacao[],
  formatar: (ms: number) => string = formatarDataHora,
): string {
  const linhas = [CABECALHO.join(';')];
  for (const m of movs) {
    linhas.push(
      [formatar(m.quando), m.numero, m.acao, m.origem, m.destino, m.descricao, m.observacao ?? '']
        .map((v) => campoCsv(v))
        .join(';'),
    );
  }
  return '﻿' + linhas.join('\r\n') + '\r\n';
}
