import { useRef, useSyncExternalStore } from 'react';
import { Camera, Images, ImageUp } from 'lucide-react';

const TOQUE = '(pointer: coarse)';
const assinar = (aviso: () => void) => {
  const mq = matchMedia(TOQUE);
  mq.addEventListener('change', aviso);
  return () => mq.removeEventListener('change', aviso);
};
/** Aparelho de toque (celular, tablet): câmera e galeria são caminhos diferentes. */
export const useToque = () => useSyncExternalStore(assinar, () => matchMedia(TOQUE).matches || navigator.maxTouchPoints > 0);

/**
 * Botões para tirar foto ou escolher uma imagem salva. No celular,
 * “Fotografar” abre a câmera direto e “Da galeria” abre as fotos salvas;
 * no computador os dois dariam no mesmo seletor de arquivo, então vira um só.
 */
export function BotoesImagem({
  aoEscolher,
  fotografar = 'Fotografar',
  desabilitado,
  classe = 'btn',
  marca,
}: {
  aoEscolher: (arquivo: File) => void;
  fotografar?: string;
  desabilitado?: boolean;
  classe?: string;
  /** data-attribute nos inputs (para testes e para distinguir leitores). */
  marca?: string;
}) {
  const toque = useToque();
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const aoMudar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) aoEscolher(f);
  };
  const extra = marca ? { [`data-${marca}`]: '' } : {};
  return (
    <>
      {toque ? (
        <>
          <button type="button" className={classe} onClick={() => camera.current?.click()} disabled={desabilitado}>
            <Camera size={19} /> {fotografar}
          </button>
          <button type="button" className={classe} onClick={() => galeria.current?.click()} disabled={desabilitado}>
            <Images size={19} /> Da galeria
          </button>
        </>
      ) : (
        <button type="button" className={classe} onClick={() => galeria.current?.click()} disabled={desabilitado}>
          <ImageUp size={19} /> Escolher imagem
        </button>
      )}
      <input ref={camera} className="oculto" type="file" accept="image/*" capture="environment" tabIndex={-1} aria-hidden="true" onChange={aoMudar} {...extra} data-origem="camera" />
      <input ref={galeria} className="oculto" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={aoMudar} {...extra} data-origem="galeria" />
    </>
  );
}
