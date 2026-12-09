import type { SVGProps } from 'react';
import type { Tipo } from '../data/types';

/** Ícones dos tipos de bem, no mesmo traço dos ícones Lucide (24 px, traço 2). */
const DESENHOS: Record<Tipo, React.ReactNode> = {
  'cadeira-giratoria': (
    <>
      <rect x="7" y="2.5" width="10" height="8" rx="2" />
      <rect x="5" y="12" width="14" height="3" rx="1.5" />
      <path d="M12 15v4M7 21.5l5-2.5 5 2.5" />
    </>
  ),
  'cadeira-fixa': (
    <>
      <path d="M7 3v18M17 3v18" />
      <path d="M7 6h10M7 9h10" />
      <rect x="5" y="12" width="14" height="2.5" rx="1" />
    </>
  ),
  'mesa-reta': (
    <>
      <rect x="2" y="7" width="20" height="3" rx="1" />
      <path d="M4 10v10M20 10v10M8 10v4h8v-4" />
    </>
  ),
  'mesa-l': <path d="M3 4h18v7h-8v9H3z" />,
  'mesa-circular': (
    <>
      <ellipse cx="12" cy="7" rx="9.5" ry="3" />
      <path d="M12 10v9M7.5 21h9" />
    </>
  ),
  resma: (
    <>
      <path d="M4 17.5 12 21l8-3.5" />
      <path d="M4 13 12 16.5 20 13" />
      <path d="M4 8.5 12 12l8-3.5L12 5z" />
    </>
  ),
  toner: (
    <>
      <rect x="2.5" y="8" width="19" height="8" rx="2" />
      <path d="M6 8V6h12v2M6 16v2h4M15 12h3" />
    </>
  ),
  caixa: (
    <>
      <path d="M3 8h18v12H3z" />
      <path d="m3 8 2-4h14l2 4M9.5 12h5" />
    </>
  ),
  outro: (
    <>
      <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
      <path d="m3 8 9 5 9-5M12 13v8" />
    </>
  ),
};

export function IconeTipo({ tipo, size = 20, ...props }: { tipo: Tipo; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {DESENHOS[tipo] ?? DESENHOS.outro}
    </svg>
  );
}
