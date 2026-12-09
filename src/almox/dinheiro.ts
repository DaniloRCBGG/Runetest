const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 12345 → "R$ 123,45" */
export const reais = (centavos: number) => fmt.format(centavos / 100);

/** "1.234,56", "1234,5", "R$ 10" → centavos; NaN se não for um valor. */
export function lerReais(texto: string): number {
  const t = texto.replace(/R\$|\s/g, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{0,2})?$|^\d+(,\d{0,2})?$/.test(t)) return NaN;
  const [inteiro, frac = ''] = t.replace(/\./g, '').split(',');
  return Number(inteiro) * 100 + Number(frac.padEnd(2, '0'));
}

/** Centavos → texto editável "1234,56". */
export const paraCampo = (centavos: number) => (centavos / 100).toFixed(2).replace('.', ',');
