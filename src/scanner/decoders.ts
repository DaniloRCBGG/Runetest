import {
  BarcodeFormat,
  BinaryBitmap,
  BitArray,
  LuminanceSource,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from '@zxing/library';
import type { Leitura } from './candidates';
import './zxingPatches';

interface DefDecodificador {
  nome: string;
  formato: BarcodeFormat;
  /** Códigos 1D leem linha a linha; o QR Code usa a imagem inteira. */
  tipo: '1d' | '2d';
  /** Dica extra ligada (além de POSSIBLE_FORMATS e TRY_HARDER). */
  extra?: DecodeHintType;
}

/**
 * Cada decodificador olha um formato só. Rodando todos sobre o mesmo quadro,
 * a mesma etiqueta pode gerar leituras diferentes (por exemplo, Code 39 com e
 * sem dígito verificador), e o funcionário escolhe a que confere.
 */
export const DECODIFICADORES: readonly DefDecodificador[] = [
  { tipo: '1d', nome: 'Code 39', formato: BarcodeFormat.CODE_39 },
  {
    tipo: '1d',
    nome: 'Code 39 c/ dígito verificador',
    formato: BarcodeFormat.CODE_39,
    extra: DecodeHintType.ASSUME_CODE_39_CHECK_DIGIT,
  },
  { tipo: '1d', nome: 'Code 128', formato: BarcodeFormat.CODE_128 },
  { tipo: '1d', nome: 'ITF (2 de 5)', formato: BarcodeFormat.ITF },
  { tipo: '1d', nome: 'EAN-13', formato: BarcodeFormat.EAN_13 },
  { tipo: '1d', nome: 'Codabar', formato: BarcodeFormat.CODABAR },
  { tipo: '2d', nome: 'QR Code', formato: BarcodeFormat.QR_CODE },
];

export interface Leitor {
  nome: string;
  tipo: '1d' | '2d';
  leitor: MultiFormatReader;
}

/**
 * Para códigos 1D o ZXing binariza cada linha com um limiar único, tirado do
 * histograma da linha inteira. Com a etiqueta sobre fundo escuro (mesa,
 * parede) esse limiar se desloca, as bordas suavizadas das barras caem todas
 * para o mesmo lado e o Code 128/ITF erram símbolos. Este binarizador entrega
 * as linhas da binarização local (limiar por bloco 8×8 do HybridBinarizer),
 * que não sofre com o fundo. É a segunda tentativa de cada decodificador 1D.
 */
class BinarizadorLocal extends HybridBinarizer {
  getBlackRow(y: number, row: BitArray): BitArray {
    return this.getBlackMatrix().getRow(y, row);
  }
  createBinarizer(source: LuminanceSource) {
    return new BinarizadorLocal(source);
  }
}

export function criarLeitores(): Leitor[] {
  return DECODIFICADORES.map((d) => {
    const dicas = new Map<DecodeHintType, unknown>();
    dicas.set(DecodeHintType.POSSIBLE_FORMATS, [d.formato]);
    dicas.set(DecodeHintType.TRY_HARDER, true);
    if (d.extra !== undefined) dicas.set(d.extra, true);
    const leitor = new MultiFormatReader();
    leitor.setHints(dicas);
    return { nome: d.nome, tipo: d.tipo, leitor };
  });
}

/** Imagem em tons de cinza: 1 byte por pixel. */
export interface ImagemCinza {
  dados: Uint8ClampedArray;
  largura: number;
  altura: number;
}

/** RGBA (ImageData) para tons de cinza, com o mesmo peso que o ZXing usa. */
export function paraCinza(rgba: Uint8ClampedArray, largura: number, altura: number): ImagemCinza {
  const dados = new Uint8ClampedArray(largura * altura);
  for (let i = 0, p = 0; i < dados.length; i++, p += 4) {
    dados[i] = (rgba[p] + 2 * rgba[p + 1] + rgba[p + 2]) >> 2;
  }
  return { dados, largura, altura };
}

/** Gira 90° no sentido horário (para etiquetas fotografadas na vertical). */
export function girar90(img: ImagemCinza): ImagemCinza {
  const { dados, largura: w, altura: h } = img;
  const out = new Uint8ClampedArray(w * h);
  // pixel (x, y) vai para (h - 1 - y, x) numa imagem de largura h
  for (let y = 0; y < h; y++) {
    const linha = y * w;
    const xDestino = h - 1 - y;
    for (let x = 0; x < w; x++) out[x * h + xDestino] = dados[linha + x];
  }
  return { dados: out, largura: h, altura: w };
}

/**
 * Roda todos os decodificadores sobre a imagem. Nunca lança erro:
 * decodificador que não acha nada simplesmente não contribui.
 */
export function decodificarImagem(img: ImagemCinza, leitores: readonly Leitor[]): Leitura[] {
  const fonte = new RGBLuminanceSource(img.dados, img.largura, img.altura);
  // Os bitmaps são compartilhados entre os decodificadores: cada binarização é calculada uma vez só.
  const padrao = new BinaryBitmap(new HybridBinarizer(fonte));
  const local = new BinaryBitmap(new BinarizadorLocal(fonte));
  const out: Leitura[] = [];
  for (const { nome, tipo, leitor } of leitores) {
    for (const bitmap of tipo === '1d' ? [padrao, local] : [padrao]) {
      try {
        const r = leitor.decodeWithState(bitmap);
        out.push({ texto: r.getText(), decodificador: nome });
        break;
      } catch {
        // NotFound / Checksum / Format: não leu com esta binarização.
      } finally {
        leitor.reset();
      }
    }
  }
  return out;
}
