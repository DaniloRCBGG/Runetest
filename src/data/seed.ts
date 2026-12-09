import { chaveTombamento } from './lookup';
import type { Bem, Tipo } from './types';

export const ORGAO = 'Órgão Exemplo';
export const NOME_APP = 'Consultor de Patrimônios';
export const SALA_ALMOX = 'Almoxarifado';

export const SALAS = [
  'Sala 101 – Protocolo',
  'Sala 105 – Tecnologia',
  'Sala 204 – Administração',
  'Sala 301 – Diretoria',
  'Almoxarifado',
  'Arquivo',
  'Recepção',
  'Auditório',
] as const;

const b = (
  numero: string,
  tipo: Tipo,
  descricao: string,
  sala: string,
  responsavel: string,
  estado: Bem['estado'],
): Bem => ({ numero, chave: chaveTombamento(numero), tipo, descricao, sala, responsavel, estado });

/** Inventário fictício para a demonstração: cadeiras, mesas e resmas. */
export const BENS_INICIAIS: readonly Bem[] = [
  // Cadeiras
  b('0012345', 'cadeira-giratoria', 'Cadeira giratória com braços', 'Sala 204 – Administração', 'Setor Administrativo', 'Bom'),
  b('0012346', 'cadeira-giratoria', 'Cadeira giratória com braços', 'Sala 204 – Administração', 'Setor Administrativo', 'Bom'),
  b('0012347', 'cadeira-giratoria', 'Cadeira giratória espaldar alto', 'Sala 301 – Diretoria', 'Diretoria', 'Novo'),
  b('0012348', 'cadeira-fixa', 'Cadeira fixa de interlocutor', 'Sala 301 – Diretoria', 'Diretoria', 'Bom'),
  b('0012349', 'cadeira-fixa', 'Cadeira fixa empilhável', 'Auditório', 'Comunicação Social', 'Regular'),
  b('0012350', 'cadeira-giratoria', 'Cadeira giratória sem braços', 'Sala 101 – Protocolo', 'Protocolo Geral', 'Regular'),
  b('0012351', 'cadeira-giratoria', 'Cadeira giratória com braços', 'Almoxarifado', 'Almoxarifado', 'Novo'),
  // Mesas
  b('0013001', 'mesa-reta', 'Mesa reta 1,20 m', 'Sala 101 – Protocolo', 'Protocolo Geral', 'Bom'),
  b('0013002', 'mesa-reta', 'Mesa reta 1,60 m com gaveteiro', 'Sala 204 – Administração', 'Setor Administrativo', 'Bom'),
  b('0013003', 'mesa-l', 'Mesa em L 1,60 × 1,60 m', 'Sala 105 – Tecnologia', 'Tecnologia da Informação', 'Bom'),
  b('0013004', 'mesa-l', 'Mesa em L 1,40 × 1,20 m', 'Sala 301 – Diretoria', 'Diretoria', 'Novo'),
  b('0013005', 'mesa-circular', 'Mesa de reunião circular Ø 1,20 m', 'Sala 301 – Diretoria', 'Diretoria', 'Bom'),
  b('0013006', 'mesa-circular', 'Mesa circular Ø 0,90 m', 'Recepção', 'Atendimento ao Público', 'Regular'),
  b('0013007', 'mesa-reta', 'Mesa reta 1,20 m', 'Almoxarifado', 'Almoxarifado', 'Novo'),
  // Resmas
  b('0014010', 'resma', 'Caixa com 10 resmas A4 75 g/m²', 'Almoxarifado', 'Almoxarifado', 'Novo'),
  b('0014011', 'resma', 'Caixa com 10 resmas A4 75 g/m²', 'Almoxarifado', 'Almoxarifado', 'Novo'),
  b('0014012', 'resma', 'Caixa com 5 resmas ofício', 'Almoxarifado', 'Almoxarifado', 'Novo'),
  b('0014013', 'resma', 'Resma A3 90 g/m²', 'Arquivo', 'Gestão Documental', 'Bom'),
];
