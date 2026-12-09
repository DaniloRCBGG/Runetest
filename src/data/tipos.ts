import type { Tipo } from './types';

export type Grupo = 'cadeiras' | 'mesas' | 'resmas' | 'outros';

export interface InfoTipo {
  nome: string;
  grupo: Grupo;
}

export const TIPOS: Record<Tipo, InfoTipo> = {
  'cadeira-giratoria': { nome: 'Cadeira giratória', grupo: 'cadeiras' },
  'cadeira-fixa': { nome: 'Cadeira fixa', grupo: 'cadeiras' },
  'mesa-reta': { nome: 'Mesa reta', grupo: 'mesas' },
  'mesa-l': { nome: 'Mesa em L', grupo: 'mesas' },
  'mesa-circular': { nome: 'Mesa circular', grupo: 'mesas' },
  resma: { nome: 'Resma de papel', grupo: 'resmas' },
  toner: { nome: 'Cartucho de toner', grupo: 'outros' },
  caixa: { nome: 'Caixa / pacote', grupo: 'outros' },
  outro: { nome: 'Outro bem', grupo: 'outros' },
};

export const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: 'cadeiras', nome: 'Cadeiras' },
  { id: 'mesas', nome: 'Mesas' },
  { id: 'resmas', nome: 'Resmas' },
  { id: 'outros', nome: 'Outros' },
];

export const TIPOS_ORDEM = Object.keys(TIPOS) as Tipo[];
