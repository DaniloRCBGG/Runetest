import { describe, expect, it } from 'vitest';
import JsBarcode from 'jsbarcode';
import { FORMATOS, opcoesEtiqueta } from './etiqueta';
import { criarLeitores, decodificarImagem } from '../scanner/decoders';
import { imagemDeCodigo } from '../scanner/testImage';
import { agruparLeituras } from '../scanner/candidates';
import { encontrarBem } from '../data/lookup';
import { BENS_INICIAIS } from '../data/seed';

describe('opcoesEtiqueta', () => {
  it('ITF ganha zero na frente quando a quantidade de dígitos é ímpar, mas imprime o número do cadastro', () => {
    const { valor, opcoes } = opcoesEtiqueta('0012345', 'ITF');
    expect(valor).toBe('00012345');
    expect(opcoes.text).toBe('0012345');
  });
  it('ITF com quantidade par fica como está', () => expect(opcoesEtiqueta('001234', 'ITF').valor).toBe('001234'));
  it('zona de silêncio de pelo menos 10 módulos', () => {
    const { opcoes } = opcoesEtiqueta('1', 'ITF', 3);
    expect(opcoes.marginLeft / opcoes.width).toBeGreaterThanOrEqual(10);
  });

  // Toda etiqueta gerada tem que ser lida, e algum candidato tem que levar ao bem certo.
  const leitores = criarLeitores();
  for (const f of FORMATOS) {
    it(`etiquetas ${f.nome} de todos os bens são lidas e encontram o bem`, () => {
      for (const bem of BENS_INICIAIS) {
        const { valor, opcoes } = opcoesEtiqueta(bem.numero, f.id);
        const alvo: { encodings?: unknown[] } = {};
        expect(() => JsBarcode(alvo, valor, opcoes)).not.toThrow();
        const img = imagemDeCodigo(valor, { format: opcoes.format, mod43: opcoes.mod43 });
        const cands = agruparLeituras(decodificarImagem(img, leitores));
        const achados = cands.map((c) => encontrarBem(BENS_INICIAIS, c.texto)?.numero);
        expect(achados, `${f.nome} ${bem.numero}`).toContain(bem.numero);
      }
    });
  }
});
