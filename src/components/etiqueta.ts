export type FormatoEtiqueta = 'CODE39' | 'CODE39_MOD43' | 'CODE128' | 'ITF';

export const FORMATOS: { id: FormatoEtiqueta; nome: string }[] = [
  { id: 'CODE39', nome: 'Code 39' },
  { id: 'CODE39_MOD43', nome: 'Code 39 + dígito verificador' },
  { id: 'CODE128', nome: 'Code 128' },
  { id: 'ITF', nome: 'ITF (2 de 5)' },
];

/**
 * Opções do JsBarcode para cada formato. O número impresso embaixo é sempre
 * o número do cadastro, mesmo quando o código carrega outra coisa (zero extra
 * do ITF, dígito verificador do Code 39) — como nas etiquetas reais.
 */
export function opcoesEtiqueta(numero: string, formato: FormatoEtiqueta, modulo = 2) {
  const valor = formato === 'ITF' && numero.length % 2 ? '0' + numero : numero;
  return {
    valor,
    opcoes: {
      format: formato === 'CODE39_MOD43' ? 'CODE39' : formato,
      mod43: formato === 'CODE39_MOD43',
      text: numero,
      width: modulo,
      height: 64 + modulo * 8,
      fontSize: 14 + modulo * 3,
      font: 'Geist Mono Variable, ui-monospace, monospace',
      fontOptions: '600',
      textMargin: 4,
      // Zona de silêncio de 12 módulos: o ITF exige pelo menos 10.
      marginLeft: modulo * 12,
      marginRight: modulo * 12,
      marginTop: 4,
      marginBottom: 4,
      background: '#ffffff',
      lineColor: '#111111',
    },
  };
}
