import JsBarcode from 'jsbarcode';
import { memo, useLayoutEffect, useRef } from 'react';

/** Código de barras pequeno (Code 128), decorativo mas legível, para os cartões. */
export const CodigoBarras = memo(function CodigoBarras({ valor, altura = 34 }: { valor: string; altura?: number }) {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (!svg.current) return;
    try {
      JsBarcode(svg.current, valor, {
        format: 'CODE128',
        width: 1.6,
        height: altura,
        displayValue: false,
        margin: 0,
        background: 'transparent',
        lineColor: 'currentColor',
      });
    } catch {
      svg.current.innerHTML = '';
    }
  }, [valor, altura]);
  return <svg ref={svg} className="mini-codigo" aria-hidden="true" />;
});
