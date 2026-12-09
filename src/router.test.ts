import { describe, expect, it } from 'vitest';
import { lerRota, linkBem, linkConsulta, linkHistorico } from './router';

describe('lerRota', () => {
  it('tela inicial é a de boas-vindas', () => {
    expect(lerRota('')).toEqual({ tela: 'inicio' });
    expect(lerRota('#/')).toEqual({ tela: 'inicio' });
    expect(lerRota('#/qualquer')).toEqual({ tela: 'inicio' });
  });
  it('leitor', () => expect(lerRota('#/ler')).toEqual({ tela: 'ler' }));
  it('consulta com e sem bem selecionado', () => {
    expect(lerRota(linkConsulta())).toEqual({ tela: 'consulta', numero: '' });
    expect(lerRota(linkConsulta('0013003'))).toEqual({ tela: 'consulta', numero: '0013003' });
  });
  it('bem com número codificado (ida e volta)', () => {
    expect(lerRota(linkBem('PAT/0012 345'))).toEqual({ tela: 'bem', numero: 'PAT/0012 345' });
    expect(lerRota('#/bem/')).toEqual({ tela: 'consulta', numero: '' });
  });
  it('histórico com e sem filtro', () => {
    expect(lerRota(linkHistorico())).toEqual({ tela: 'historico', filtro: '' });
    expect(lerRota(linkHistorico('0012345'))).toEqual({ tela: 'historico', filtro: '0012345' });
  });
  it('etiquetas', () => expect(lerRota('#/etiquetas')).toEqual({ tela: 'etiquetas' }));
});
