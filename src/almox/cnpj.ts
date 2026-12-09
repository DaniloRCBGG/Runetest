/** CNPJ: só dígitos, máscara e dígitos verificadores (módulo 11). */
export const soDigitos = (s: string) => s.replace(/\D/g, '');

function digito(base: string): number {
  let peso = base.length - 7;
  let soma = 0;
  for (const c of base) {
    soma += Number(c) * peso--;
    if (peso < 2) peso = 9;
  }
  const r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

export function validarCnpj(entrada: string): boolean {
  const d = soDigitos(entrada);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv1 = digito(d.slice(0, 12));
  const dv2 = digito(d.slice(0, 12) + dv1);
  return d.endsWith(`${dv1}${dv2}`);
}

/** Completa os 2 dígitos verificadores de uma base de 12 dígitos. */
export function completarCnpj(base12: string): string {
  const b = soDigitos(base12);
  if (b.length !== 12) throw new Error('A base do CNPJ tem 12 dígitos.');
  const dv1 = digito(b);
  return b + dv1 + digito(b + dv1);
}

/** Máscara progressiva (serve para o campo enquanto se digita). */
export function formatarCnpj(entrada: string): string {
  const d = soDigitos(entrada).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}
