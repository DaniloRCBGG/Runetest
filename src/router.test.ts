import { describe, expect, it } from 'vitest';
import { lerRota, linkBem, linkHistorico } from './router';

describe('lerRota', () => {
  it('tela inicial é o leitor', () => {
    expect(lerRota('')).toEqual({ tela: 'ler' });
    expect(lerRota('#/')).toEqual({ tela: 'ler' });
    expect(lerRota('#/qualquer')).toEqual({ tela: 'ler' });
  });
  it('bem com número codificado (ida e volta)', () => {
    expect(lerRota(linkBem('PAT/0012 345'))).toEqual({ tela: 'bem', numero: 'PAT/0012 345' });
  });
  it('histórico com e sem filtro', () => {
    expect(lerRota(linkHistorico())).toEqual({ tela: 'historico', filtro: '' });
    expect(lerRota(linkHistorico('0012345'))).toEqual({ tela: 'historico', filtro: '0012345' });
  });
  it('etiquetas', () => expect(lerRota('#/etiquetas')).toEqual({ tela: 'etiquetas' }));
});
