import type { FotoPreparada } from './fotos';

/** Lado maior da foto guardada e da miniatura (px). */
export const LADO_FOTO = 1600;
export const LADO_MINIATURA = 360;

/** Reduz para caber em `max` no lado maior, sem ampliar. */
export function tamanhoAjustado(largura: number, altura: number, max: number): { largura: number; altura: number } {
  const f = Math.min(1, max / Math.max(largura, altura));
  return { largura: Math.max(1, Math.round(largura * f)), altura: Math.max(1, Math.round(altura * f)) };
}

async function abrir(arquivo: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    // Respeita a orientação do EXIF (fotos de celular em pé).
    return await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(arquivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function jpeg(fonte: CanvasImageSource, w: number, h: number, alvo: { largura: number; altura: number }, qualidade: number): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = alvo.largura;
  c.height = alvo.altura;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fonte, 0, 0, w, h, 0, 0, alvo.largura, alvo.altura);
  return new Promise((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível processar a foto.'))), 'image/jpeg', qualidade));
}

/**
 * Prepara a foto para guardar no aparelho: reduz (uma foto de celular tem
 * vários MB) e gera a miniatura das listas.
 */
export async function prepararFoto(arquivo: Blob): Promise<FotoPreparada> {
  if (arquivo.type && !arquivo.type.startsWith('image/')) throw new Error('O arquivo escolhido não é uma imagem.');
  let fonte: ImageBitmap | HTMLImageElement;
  try {
    fonte = await abrir(arquivo);
  } catch {
    throw new Error('Não foi possível abrir esta imagem.');
  }
  const w = 'naturalWidth' in fonte ? fonte.naturalWidth : fonte.width;
  const h = 'naturalHeight' in fonte ? fonte.naturalHeight : fonte.height;
  try {
    const grande = tamanhoAjustado(w, h, LADO_FOTO);
    const [imagem, miniatura] = await Promise.all([
      jpeg(fonte, w, h, grande, 0.84),
      jpeg(fonte, w, h, tamanhoAjustado(w, h, LADO_MINIATURA), 0.78),
    ]);
    return { imagem, miniatura, ...grande };
  } finally {
    if ('close' in fonte) fonte.close();
  }
}

/** Pede ao navegador para não apagar os dados locais quando faltar espaço. */
export function pedirArmazenamentoPersistente() {
  void navigator.storage?.persist?.().catch(() => {});
}
