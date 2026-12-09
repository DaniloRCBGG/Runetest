import { useEffect, useState } from 'react';

/**
 * Rotas por hash (#/historico): funcionam no GitHub Pages sem configuração
 * de servidor e continuam funcionando offline e ao recarregar.
 */
export type Rota =
  | { tela: 'ler' }
  | { tela: 'bem'; numero: string }
  | { tela: 'historico'; filtro: string }
  | { tela: 'etiquetas' };

export function lerRota(hash: string): Rota {
  const [caminho, ...resto] = hash.replace(/^#\/?/, '').split('/');
  const arg = decodeURIComponent(resto.join('/'));
  switch (caminho) {
    case 'bem':
      return arg ? { tela: 'bem', numero: arg } : { tela: 'ler' };
    case 'historico':
      return { tela: 'historico', filtro: arg };
    case 'etiquetas':
      return { tela: 'etiquetas' };
    default:
      return { tela: 'ler' };
  }
}

export const linkBem = (numero: string) => `#/bem/${encodeURIComponent(numero)}`;
export const linkHistorico = (filtro = '') => `#/historico${filtro ? '/' + encodeURIComponent(filtro) : ''}`;

export function irPara(link: string) {
  window.location.hash = link;
}

export function useRota(): Rota {
  const [rota, setRota] = useState(() => lerRota(window.location.hash));
  useEffect(() => {
    const aoMudar = () => {
      setRota(lerRota(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  return rota;
}
