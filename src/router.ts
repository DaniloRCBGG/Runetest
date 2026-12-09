import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * Rotas por hash (#/consulta): funcionam no GitHub Pages sem configuração
 * de servidor e continuam funcionando offline e ao recarregar.
 */
export type Rota =
  | { tela: 'inicio' }
  | { tela: 'ler' }
  | { tela: 'consulta'; numero: string }
  | { tela: 'bem'; numero: string }
  | { tela: 'historico'; filtro: string }
  | { tela: 'etiquetas'; numero: string }
  | { tela: 'almox'; aba: AbaAlmox }
  | { tela: 'material'; codigo: string }
  | { tela: 'despachar'; item: string }
  | { tela: 'guia'; id: string }
  | { tela: 'receber'; cnpj: string }
  | { tela: 'entrada'; id: string };

export type AbaAlmox = 'estoque' | 'despachos' | 'recebimentos' | 'fornecedores';
const ABAS_ALMOX: readonly AbaAlmox[] = ['estoque', 'despachos', 'recebimentos', 'fornecedores'];

export function lerRota(hash: string): Rota {
  const [caminho, ...resto] = hash.replace(/^#\/?/, '').split('/');
  const arg = decodeURIComponent(resto.join('/'));
  switch (caminho) {
    case 'ler':
      return { tela: 'ler' };
    case 'consulta':
      return { tela: 'consulta', numero: arg };
    case 'bem':
      return arg ? { tela: 'bem', numero: arg } : { tela: 'consulta', numero: '' };
    case 'historico':
      return { tela: 'historico', filtro: arg };
    case 'etiquetas':
      return { tela: 'etiquetas', numero: arg };
    case 'almox':
      return { tela: 'almox', aba: (ABAS_ALMOX as readonly string[]).includes(arg) ? (arg as AbaAlmox) : 'estoque' };
    case 'material':
      return arg ? { tela: 'material', codigo: arg } : { tela: 'almox', aba: 'estoque' };
    case 'despachar':
      return { tela: 'despachar', item: arg };
    case 'guia':
      return arg ? { tela: 'guia', id: arg } : { tela: 'almox', aba: 'despachos' };
    case 'receber':
      return { tela: 'receber', cnpj: arg };
    case 'entrada':
      return arg ? { tela: 'entrada', id: arg } : { tela: 'almox', aba: 'recebimentos' };
    default:
      return { tela: 'inicio' };
  }
}

const comArg = (base: string, arg: string) => `${base}${arg ? '/' + encodeURIComponent(arg) : ''}`;
export const linkBem = (numero: string) => `#/bem/${encodeURIComponent(numero)}`;
export const linkConsulta = (numero = '') => comArg('#/consulta', numero);
export const linkHistorico = (filtro = '') => comArg('#/historico', filtro);
export const linkEtiquetas = (numero = '') => comArg('#/etiquetas', numero);
export const linkAlmox = (aba: AbaAlmox = 'estoque') => (aba === 'estoque' ? '#/almox' : `#/almox/${aba}`);
export const linkMaterial = (codigo: string) => `#/material/${encodeURIComponent(codigo)}`;
export const linkDespachar = (item = '') => comArg('#/despachar', item);
export const linkGuia = (id: string) => `#/guia/${encodeURIComponent(id)}`;
export const linkReceber = (cnpj = '') => comArg('#/receber', cnpj);
export const linkEntrada = (id: string) => `#/entrada/${encodeURIComponent(id)}`;

export function irPara(link: string) {
  window.location.hash = link;
}

/** Só a seleção do inventário ou a aba interna mudou: sem animação de página nem rolar para o topo. */
const mesmaTela = (a: Rota, b: Rota) => a.tela === b.tela && (a.tela === 'consulta' || a.tela === 'almox');

export function useRota(): Rota {
  const [rota, setRota] = useState(() => lerRota(window.location.hash));
  const atual = useRef(rota);
  useEffect(() => {
    const aoMudar = () => {
      const nova = lerRota(window.location.hash);
      const anterior = atual.current;
      atual.current = nova;
      if (mesmaTela(anterior, nova)) return setRota(nova);
      const trocar = () => {
        flushSync(() => setRota(nova));
        window.scrollTo({ top: 0 });
      };
      // View Transitions API: troca de tela com transição suave (Chrome, Edge, Safari 18+).
      const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
      if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(trocar);
      else trocar();
    };
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  return rota;
}
