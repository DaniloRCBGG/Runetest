import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Move3d } from 'lucide-react';
import type { Tipo } from '../data/types';
import { TIPOS } from '../data/tipos';
import { IconeTipo } from '../components/IconeTipo';
import type { Arrasto } from './Holograma3D';

const Holograma3D = lazy(() => import('./Holograma3D'));

function temWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function usePrefereMenosMovimento() {
  const [reduzir, setReduzir] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const aoMudar = () => setReduzir(mq.matches);
    mq.addEventListener('change', aoMudar);
    return () => mq.removeEventListener('change', aoMudar);
  }, []);
  return reduzir;
}

class SemWebGL extends Component<{ reserva: ReactNode; children: ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() {
    return { erro: true };
  }
  render() {
    return this.state.erro ? this.props.reserva : this.props.children;
  }
}

/**
 * Palco do holograma: moldura, rótulos e o 3D (carregado sob demanda).
 * Fora da tela, o 3D para de desenhar (economiza bateria). Sem WebGL,
 * mostra o ícone do tipo com o mesmo brilho.
 */
export function Holograma({ tipo, numero, legenda }: { tipo: Tipo; numero?: string; legenda?: string }) {
  const palco = useRef<HTMLDivElement>(null);
  const arrasto = useRef<Arrasto>({ ativo: false, angulo: 0.6, velocidade: 0 });
  const ultimoX = useRef(0);
  const [visivel, setVisivel] = useState(false);
  const [webgl] = useState(temWebGL);
  const reduzir = usePrefereMenosMovimento();

  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { rootMargin: '80px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const reserva = (
    <div className="holo-reserva">
      <IconeTipo tipo={tipo} size={120} strokeWidth={1.2} />
    </div>
  );

  return (
    <div
      ref={palco}
      className="holo"
      role="img"
      aria-label={`Holograma: ${TIPOS[tipo].nome}${numero ? `, bem ${numero}` : ''}`}
      onPointerDown={(e) => {
        arrasto.current.ativo = true;
        arrasto.current.velocidade = 0;
        ultimoX.current = e.clientX;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!arrasto.current.ativo) return;
        const dx = e.clientX - ultimoX.current;
        ultimoX.current = e.clientX;
        arrasto.current.angulo += dx * 0.012;
        arrasto.current.velocidade = dx * 0.0025;
      }}
      onPointerUp={() => (arrasto.current.ativo = false)}
      onPointerCancel={() => (arrasto.current.ativo = false)}
    >
      <div className="holo-grade" aria-hidden="true" />
      {webgl ? (
        <SemWebGL reserva={reserva}>
          <Suspense fallback={<div className="holo-carregando" aria-hidden="true" />}>
            <Holograma3D
              tipo={tipo}
              chave={numero ?? tipo}
              ativo={visivel && document.visibilityState !== 'hidden'}
              movimento={reduzir ? 0 : 1}
              arrasto={arrasto}
            />
          </Suspense>
        </SemWebGL>
      ) : (
        reserva
      )}
      <div className="holo-hud" aria-hidden="true">
        <span className="holo-canto tl" />
        <span className="holo-canto tr" />
        <span className="holo-canto bl" />
        <span className="holo-canto br" />
        <div className="holo-topo">
          <span className="holo-tag">
            <IconeTipo tipo={tipo} size={14} /> {TIPOS[tipo].nome}
          </span>
          {legenda && <span className="holo-legenda">{legenda}</span>}
        </div>
        <div className="holo-base">
          {numero ? <span className="holo-num">{numero}</span> : <span />}
          {webgl && (
            <span className="holo-dica">
              <Move3d size={14} /> arraste para girar
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
