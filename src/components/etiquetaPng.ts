import JsBarcode from 'jsbarcode';
import { ORGAO } from '../data/seed';
import { opcoesEtiqueta, type FormatoEtiqueta } from './etiqueta';

const SANS = "'Geist Variable', system-ui, sans-serif";

/**
 * Desenha a etiqueta num PNG (fundo branco, código com zona de silêncio),
 * para salvar no aparelho e testar a leitura por foto.
 */
export async function etiquetaPng(numero: string, formato: FormatoEtiqueta, descricao?: string): Promise<Blob> {
  await document.fonts?.ready;
  const codigo = document.createElement('canvas');
  const { valor, opcoes } = opcoesEtiqueta(numero, formato, 4);
  JsBarcode(codigo, valor, opcoes);

  const pad = 36;
  const topo = 46;
  const base = descricao ? 44 : 8;
  const c = document.createElement('canvas');
  c.width = Math.max(codigo.width, 520) + pad * 2;
  c.height = codigo.height + pad * 2 + topo + base;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#c9c4c1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, c.width - 2, c.height - 2);

  ctx.fillStyle = '#333333';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `700 22px ${SANS}`;
  ctx.fillText(`${ORGAO.toUpperCase()} · PATRIMÔNIO`, c.width / 2, pad);
  ctx.drawImage(codigo, (c.width - codigo.width) / 2, pad + topo);
  if (descricao) {
    ctx.font = `500 22px ${SANS}`;
    ctx.fillText(descricao, c.width / 2, pad + topo + codigo.height + 14, c.width - pad * 2);
  }
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível gerar a imagem.'))), 'image/png'));
}

/** Salva o arquivo: compartilhar (salvar nas fotos) no celular, download no computador. */
export async function salvarArquivo(blob: Blob, nome: string, preferirCompartilhar: boolean): Promise<'compartilhado' | 'baixado' | 'cancelado'> {
  const arquivo = new File([blob], nome, { type: blob.type });
  if (preferirCompartilhar && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: nome });
      return 'compartilhado';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelado';
      // Outros erros (ex.: sem permissão): cai para o download.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'baixado';
}
