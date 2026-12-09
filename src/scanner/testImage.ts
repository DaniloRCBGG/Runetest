import JsBarcode from 'jsbarcode';
import type { ImagemCinza } from './decoders';

/**
 * Desenha um código de barras 1D em tons de cinza, sem navegador, a partir
 * das barras que o JsBarcode calcula. Usado nos testes de decodificação.
 */
export function imagemDeCodigo(
  texto: string,
  opcoes: { format: string; mod43?: boolean },
  { modulo = 3, altura = 80, margemModulos = 14, alturaTotal = 140, fundo = 255, bordaFundo = 0, desfoque = 0 } = {},
): ImagemCinza {
  const alvo: { encodings?: { data: string }[] } = {};
  JsBarcode(alvo, texto, { ...opcoes, displayValue: false });
  const barras = (alvo.encodings ?? []).map((e) => e.data).join('');
  // `modulo` pode ser fracionário (como numa foto): bordas arredondadas por barra.
  const largura = Math.round((barras.length + 2 * margemModulos) * modulo);
  const dados = new Uint8ClampedArray(largura * alturaTotal).fill(255);
  const topo = Math.floor((alturaTotal - altura) / 2);
  for (let i = 0; i < barras.length; i++) {
    if (barras[i] !== '1') continue;
    const x0 = Math.round((margemModulos + i) * modulo);
    const x1 = Math.round((margemModulos + i + 1) * modulo);
    for (let y = topo; y < topo + altura; y++) dados.fill(0, y * largura + x0, y * largura + x1);
  }
  let img: ImagemCinza = { dados, largura, altura: alturaTotal };
  if (bordaFundo > 0) img = emoldurar(img, bordaFundo, fundo);
  if (desfoque > 0) img = desfocar(img, desfoque);
  return img;
}

/** Põe a etiqueta (branca) no meio de uma área de cor `fundo`, como sobre uma mesa. */
function emoldurar(img: ImagemCinza, borda: number, fundo: number): ImagemCinza {
  const largura = img.largura + 2 * borda;
  const altura = img.altura + 2 * borda;
  const dados = new Uint8ClampedArray(largura * altura).fill(fundo);
  for (let y = 0; y < img.altura; y++)
    dados.set(img.dados.subarray(y * img.largura, (y + 1) * img.largura), (y + borda) * largura + borda);
  return { dados, largura, altura };
}

/** Desfoque horizontal (média móvel de 2r+1 pixels), simulando foco imperfeito. */
function desfocar(img: ImagemCinza, r: number): ImagemCinza {
  const { largura, altura } = img;
  const dados = new Uint8ClampedArray(img.dados.length);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      let soma = 0;
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        if (xx >= 0 && xx < largura) {
          soma += img.dados[y * largura + xx];
          n++;
        }
      }
      dados[y * largura + x] = soma / n;
    }
  }
  return { dados, largura, altura };
}
