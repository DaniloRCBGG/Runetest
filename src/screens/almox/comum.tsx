import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, CircleX, Clock, PackageX, Truck } from 'lucide-react';
import { situacao, NOME_SITUACAO, type Situacao } from '../../almox/estoque';
import type { Material, StatusDespacho, StatusEntrada } from '../../data/types';

export const fmtData = (ms: number) => new Date(ms).toLocaleDateString('pt-BR');
export const fmtDataHora = (ms: number) =>
  `${new Date(ms).toLocaleDateString('pt-BR')} ${new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
export const fmtQtd = (n: number) => n.toLocaleString('pt-BR');

/** Unidade no plural quando a quantidade pede: resma → resmas. */
export function unidadeDe(n: number, unidade: string) {
  if (n === 1) return unidade;
  return unidade.endsWith('m') ? unidade.slice(0, -1) + 'ns' : /[rsz]$/.test(unidade) ? unidade + 'es' : unidade + 's';
}

/** "1 resma", "12 resmas", "3 unidades"… */
export const qtdUnidade = (n: number, unidade: string) => `${fmtQtd(n)} ${unidadeDe(n, unidade)}`;

const SIT: Record<Situacao, { classe: string; Icone: typeof CircleCheck }> = {
  ok: { classe: 'selo-bom', Icone: CircleCheck },
  baixo: { classe: 'selo-regular', Icone: CircleAlert },
  zerado: { classe: 'selo-avaria', Icone: PackageX },
};

export function SeloSituacao({ material }: { material: Pick<Material, 'saldo' | 'estoqueMinimo'> }) {
  const s = situacao(material.saldo, material.estoqueMinimo);
  const { classe, Icone } = SIT[s];
  return (
    <span className={`selo ${classe}`}>
      <Icone size={13} aria-hidden="true" /> {NOME_SITUACAO[s]}
    </span>
  );
}

/** Barra do saldo: o traço marca o estoque mínimo. */
export function BarraSaldo({ material }: { material: Pick<Material, 'saldo' | 'estoqueMinimo'> }) {
  const teto = Math.max(material.estoqueMinimo * 2, material.saldo, 1);
  const s = situacao(material.saldo, material.estoqueMinimo);
  return (
    <span className={`barra-saldo barra-${s}`} aria-hidden="true">
      <span className="barra-saldo-valor" style={{ width: `${(material.saldo / teto) * 100}%` }} />
      <span className="barra-saldo-min" style={{ left: `${(material.estoqueMinimo / teto) * 100}%` }} />
    </span>
  );
}

const ST_DESPACHO: Record<StatusDespacho, { nome: string; classe: string; Icone: typeof Truck }> = {
  transito: { nome: 'Em trânsito', classe: 'selo-regular', Icone: Truck },
  recebido: { nome: 'Recebido', classe: 'selo-bom', Icone: CircleCheck },
  cancelado: { nome: 'Cancelado', classe: 'selo-neutro', Icone: CircleX },
};
export function SeloDespacho({ status }: { status: StatusDespacho }) {
  const { nome, classe, Icone } = ST_DESPACHO[status];
  return (
    <span className={`selo ${classe}`}>
      <Icone size={13} aria-hidden="true" /> {nome}
    </span>
  );
}

const ST_ENTRADA: Record<StatusEntrada, { nome: string; classe: string; Icone: typeof Clock }> = {
  aguardando: { nome: 'Aguardando conferência', classe: 'selo-regular', Icone: Clock },
  definitivo: { nome: 'Recebimento definitivo', classe: 'selo-bom', Icone: CircleCheck },
  recusado: { nome: 'Recusado', classe: 'selo-avaria', Icone: CircleX },
};
export function SeloEntrada({ status }: { status: StatusEntrada }) {
  const { nome, classe, Icone } = ST_ENTRADA[status];
  return (
    <span className={`selo ${classe}`}>
      <Icone size={13} aria-hidden="true" /> {nome}
    </span>
  );
}

export function Passo({ n, titulo, children, extra }: { n: number; titulo: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <section className="passo" aria-labelledby={`passo-${n}`}>
      <header className="passo-cabeca">
        <span className="passo-n" aria-hidden="true">
          {n}
        </span>
        <h2 id={`passo-${n}`}>{titulo}</h2>
        {extra}
      </header>
      {children}
    </section>
  );
}

export const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
