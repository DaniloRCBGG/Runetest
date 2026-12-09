import { describe, expect, it } from 'vitest';
import { lerRota, linkAlmox, linkBem, linkConsulta, linkDespachar, linkEntrada, linkEtiquetas, linkGuia, linkHistorico, linkMaterial, linkReceber } from './router';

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
  it('etiquetas, com bem pré-selecionado', () => {
    expect(lerRota('#/etiquetas')).toEqual({ tela: 'etiquetas', numero: '' });
    expect(lerRota(linkEtiquetas('0015001'))).toEqual({ tela: 'etiquetas', numero: '0015001' });
  });
  it('almoxarifado e abas internas', () => {
    expect(lerRota(linkAlmox())).toEqual({ tela: 'almox', aba: 'estoque' });
    expect(lerRota(linkAlmox('despachos'))).toEqual({ tela: 'almox', aba: 'despachos' });
    expect(lerRota('#/almox/xyz')).toEqual({ tela: 'almox', aba: 'estoque' });
  });
  it('documentos e material', () => {
    expect(lerRota(linkMaterial('MAT-0001'))).toEqual({ tela: 'material', codigo: 'MAT-0001' });
    expect(lerRota(linkGuia('GR-2026-0001'))).toEqual({ tela: 'guia', id: 'GR-2026-0001' });
    expect(lerRota(linkEntrada('ENT-2026-0002'))).toEqual({ tela: 'entrada', id: 'ENT-2026-0002' });
    expect(lerRota('#/guia/')).toEqual({ tela: 'almox', aba: 'despachos' });
    expect(lerRota(linkReceber())).toEqual({ tela: 'receber', cnpj: '' });
    expect(lerRota(linkReceber('11222333000181'))).toEqual({ tela: 'receber', cnpj: '11222333000181' });
    expect(lerRota(linkDespachar())).toEqual({ tela: 'despachar', item: '' });
    expect(lerRota(linkDespachar('MAT-0003'))).toEqual({ tela: 'despachar', item: 'MAT-0003' });
  });
});
