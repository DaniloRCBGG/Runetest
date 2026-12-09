import { describe, expect, it } from 'vitest';
import { criarLeitores, decodificarImagem, girar90, paraCinza } from './decoders';
import { agruparLeituras } from './candidates';
import { imagemDeCodigo } from './testImage';
import { encontrarBem } from '../data/lookup';

const leitores = criarLeitores();
const nomes = (img: Parameters<typeof decodificarImagem>[0]) =>
  decodificarImagem(img, leitores).map((l) => `${l.decodificador}=${l.texto}`).sort();

describe('decodificarImagem', () => {
  it('lê Code 39 só pelo decodificador de Code 39', () => {
    expect(nomes(imagemDeCodigo('0012345', { format: 'CODE39' }))).toEqual(['Code 39=0012345']);
  });

  it('Code 39 com dígito verificador gera dois candidatos', () => {
    // O dígito mod 43 de 0012345 é F. Sem assumir o dígito, sai "0012345F";
    // assumindo, sai "0012345". O funcionário escolhe o que confere.
    const leituras = decodificarImagem(imagemDeCodigo('0012345', { format: 'CODE39', mod43: true }), leitores);
    const cands = agruparLeituras(leituras);
    expect(cands.map((c) => c.texto).sort()).toEqual(['0012345', '0012345F']);
    const certo = cands.find((c) => c.texto === '0012345');
    expect(certo?.decodificadores).toEqual(['Code 39 c/ dígito verificador']);
  });

  it('lê Code 128', () => {
    expect(nomes(imagemDeCodigo('0013001', { format: 'CODE128' }))).toEqual(['Code 128=0013001']);
  });

  it('lê ITF com o zero extra, e a busca acha o bem mesmo assim', () => {
    const leituras = decodificarImagem(imagemDeCodigo('00012345', { format: 'ITF' }), leitores);
    expect(leituras.map((l) => `${l.decodificador}=${l.texto}`)).toEqual(['ITF (2 de 5)=00012345']);
    expect(encontrarBem([{ numero: '0012345' }], leituras[0].texto)?.numero).toBe('0012345');
  });

  it('lê EAN-13', () => {
    expect(nomes(imagemDeCodigo('7891234567895', { format: 'EAN13' }))).toEqual(['EAN-13=7891234567895']);
  });

  it('lê Codabar', () => {
    const lidos = nomes(imagemDeCodigo('A0012345A', { format: 'codabar' }));
    expect(lidos).toHaveLength(1);
    expect(lidos[0]).toMatch(/^Codabar=A?0012345A?$/);
  });

  it('lê etiqueta fotografada de lado depois de girar 90°', () => {
    const deLado = girar90(girar90(girar90(imagemDeCodigo('0012346', { format: 'CODE128' }))));
    expect(nomes(deLado)).toEqual([]);
    expect(nomes(girar90(deLado))).toEqual(['Code 128=0012346']);
  });

  it('não lê nada numa imagem em branco', () => {
    expect(decodificarImagem({ dados: new Uint8ClampedArray(200 * 100).fill(255), largura: 200, altura: 100 }, leitores)).toEqual([]);
  });

  it('pode ser chamado várias vezes com os mesmos leitores', () => {
    const img = imagemDeCodigo('0012347', { format: 'CODE39' });
    expect(nomes(img)).toEqual(nomes(img));
  });
});

describe('larguras de módulo fracionárias (como na câmera)', () => {
  const casos = [
    ['0012345', 'CODE39', 'Code 39'],
    ['0012345', 'CODE128', 'Code 128'],
    ['00012345', 'ITF', 'ITF (2 de 5)'],
  ] as const;
  for (const [texto, format, nome] of casos) {
    for (const modulo of [2, 2.25, 2.5, 2.75, 3.3, 4.6]) {
      it(`${nome} com módulo de ${modulo} px`, () => {
        expect(nomes(imagemDeCodigo(texto, { format }, { modulo }))).toContain(`${nome}=${texto}`);
      });
    }
  }
});

describe('etiqueta sobre fundo escuro, desfocada (como na câmera)', () => {
  const casos = [
    ['0012345', 'CODE39', 'Code 39'],
    ['0012345', 'CODE128', 'Code 128'],
    ['00012345', 'ITF', 'ITF (2 de 5)'],
  ] as const;
  for (const [texto, format, nome] of casos) {
    for (const fundo of [60, 128]) {
      for (const modulo of [2.3, 2.7, 3.4]) {
        // Limite conhecido: ITF com barra fina (2,3 px) menor que o desfoque (3 px).
        const limite = format === 'ITF' && modulo < 2.5;
        (limite ? it.fails : it)(`${nome}, fundo ${fundo}, módulo ${modulo} px${limite ? ' (limite conhecido)' : ''}`, () => {
          const img = imagemDeCodigo(texto, { format }, { modulo, fundo, bordaFundo: 120, desfoque: 1 });
          expect(nomes(img)).toContain(`${nome}=${texto}`);
        });
      }
    }
  }
});

describe('paraCinza / girar90', () => {
  it('converte RGBA em cinza', () => {
    const rgba = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    expect([...paraCinza(rgba, 2, 1).dados]).toEqual([255, 0]);
  });
  it('gira 90° no sentido horário', () => {
    // 1 2 3      4 1
    // 4 5 6  ->  5 2
    //            6 3
    const r = girar90({ dados: new Uint8ClampedArray([1, 2, 3, 4, 5, 6]), largura: 3, altura: 2 });
    expect(r.largura).toBe(2);
    expect(r.altura).toBe(3);
    expect([...r.dados]).toEqual([4, 1, 5, 2, 6, 3]);
  });
});
