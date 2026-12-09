import { BitArray, Code128Reader, ITFReader, NotFoundException, OneDReader } from '@zxing/library';

/*
 * Correções de dois bugs do port JavaScript do ZXing (@zxing/library 0.21.x)
 * que derrubam a leitura pela câmera, embora passem em imagens "perfeitas".
 * Cada correção reproduz o comportamento do ZXing original em Java.
 */

/**
 * 1) Correção do ITFReader do @zxing/library 0.21.x.
 *
 * O port para JavaScript calcula a largura da barra fina como
 * `(fim - início) / 4` sem arredondar (no ZXing original em Java é inteiro).
 * Na checagem da zona de silêncio, `quietCount = larguraFina * 10` vira um
 * número fracionário (ex.: 27,5), o laço desconta de 1 em 1 e nunca chega
 * exatamente a 0 — então TODO ITF cuja guarda de início não mede múltiplo de 4
 * pixels é rejeitado. Numa câmera isso é a regra, não a exceção.
 *
 * Aqui a largura é truncada como no Java. Regressão coberta em
 * decoders.test.ts ("larguras de módulo fracionárias").
 */
type ITFInterno = { narrowLineWidth: number };

const proto = ITFReader.prototype as unknown as {
  validateQuietZone(this: ITFInterno, row: BitArray, startPattern: number): void;
};

proto.validateQuietZone = function (this: ITFInterno, row: BitArray, startPattern: number) {
  let quietCount = Math.floor(this.narrowLineWidth) * 10;
  quietCount = quietCount < startPattern ? quietCount : startPattern;
  for (let i = startPattern - 1; quietCount > 0 && i >= 0; i--) {
    if (row.get(i)) break;
    quietCount--;
  }
  if (quietCount !== 0) throw new NotFoundException();
};

/**
 * 2) Correção do Code128Reader.findStartPattern.
 *
 * Ao deslizar a janela de 6 larguras procurando o padrão de início, o port
 * faz `counters = counters.slice(2)`, o que encolhe o Int32Array para 4
 * posições (as escritas nas posições 4 e 5 são ignoradas). O Java usa
 * System.arraycopy no mesmo vetor. Efeito: o Code 128 só era achado se a
 * primeira mancha preta da linha fosse o próprio código — qualquer coisa
 * escura antes (mesa, borda, sombra) impedia a leitura.
 */
interface Code128Estatico {
  CODE_PATTERNS: Int32Array[];
  MAX_AVG_VARIANCE: number;
  MAX_INDIVIDUAL_VARIANCE: number;
  CODE_START_A: number;
  CODE_START_C: number;
  findStartPattern(row: BitArray): Int32Array;
}
const C128 = Code128Reader as unknown as Code128Estatico;
const variancia = (OneDReader as unknown as {
  patternMatchVariance(c: Int32Array, p: Int32Array, max: number): number;
}).patternMatchVariance;

C128.findStartPattern = function (row: BitArray): Int32Array {
  const width = row.getSize();
  const rowOffset = row.getNextSet(0);
  const patternLength = 6;
  const counters = new Int32Array(patternLength);
  let counterPosition = 0;
  let patternStart = rowOffset;
  let isWhite = false;
  for (let i = rowOffset; i < width; i++) {
    if (row.get(i) !== isWhite) {
      counters[counterPosition]++;
    } else {
      if (counterPosition === patternLength - 1) {
        let bestVariance = C128.MAX_AVG_VARIANCE;
        let bestMatch = -1;
        for (let startCode = C128.CODE_START_A; startCode <= C128.CODE_START_C; startCode++) {
          const v = variancia(counters, C128.CODE_PATTERNS[startCode], C128.MAX_INDIVIDUAL_VARIANCE);
          if (v < bestVariance) {
            bestVariance = v;
            bestMatch = startCode;
          }
        }
        // Zona de silêncio antes do início: pelo menos metade da largura do padrão.
        if (bestMatch >= 0 && row.isRange(Math.max(0, Math.floor(patternStart - (i - patternStart) / 2)), patternStart, false)) {
          return Int32Array.from([patternStart, i, bestMatch]);
        }
        patternStart += counters[0] + counters[1];
        counters.copyWithin(0, 2, 2 + counterPosition - 1);
        counters[counterPosition - 1] = 0;
        counters[counterPosition] = 0;
        counterPosition--;
      } else {
        counterPosition++;
      }
      counters[counterPosition] = 1;
      isWhite = !isWhite;
    }
  }
  throw new NotFoundException();
};
