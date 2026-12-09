import JsBarcode from 'jsbarcode';
import { useLayoutEffect, useRef } from 'react';
import { ORGAO } from '../data/seed';
import type { Tipo } from '../data/types';
import { opcoesEtiqueta, type FormatoEtiqueta } from './etiqueta';
import { IconeTipo } from './IconeTipo';

export function Etiqueta({
  numero,
  descricao,
  tipo,
  formato,
  modulo = 2,
}: {
  numero: string;
  descricao?: string;
  tipo?: Tipo;
  formato: FormatoEtiqueta;
  modulo?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (!svg.current) return;
    const { valor, opcoes } = opcoesEtiqueta(numero, formato, modulo);
    try {
      JsBarcode(svg.current, valor, opcoes);
    } catch {
      svg.current.innerHTML = '';
    }
  }, [numero, formato, modulo]);
  return (
    <figure className="etiqueta">
      <figcaption>
        {tipo && <IconeTipo tipo={tipo} size={13} />} {ORGAO.toUpperCase()} · PATRIMÔNIO
      </figcaption>
      <svg ref={svg} role="img" aria-label={`Código de barras do bem ${numero}`} />
      {descricao && <div className="etiqueta-desc">{descricao}</div>}
    </figure>
  );
}
