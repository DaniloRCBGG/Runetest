import { chaveTombamento } from './lookup';
import type { Bem } from './types';

export const ORGAO = 'Órgão Exemplo';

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

const b = (numero: string, descricao: string, sala: string, responsavel: string, estado: Bem['estado']): Bem => ({
  numero,
  chave: chaveTombamento(numero),
  descricao,
  sala,
  responsavel,
  estado,
});

/** Cadastro fictício para a demonstração. */
export const BENS_INICIAIS: readonly Bem[] = [
  b('0012345', 'Cadeira giratória com braços', 'Sala 204 – Administração', 'Setor Administrativo', 'Bom'),
  b('0012346', 'Mesa de escritório 1,40 m', 'Sala 204 – Administração', 'Setor Administrativo', 'Bom'),
  b('0012347', 'Monitor 24 polegadas', 'Sala 105 – Tecnologia', 'Tecnologia da Informação', 'Regular'),
  b('0012348', 'Computador de mesa', 'Sala 105 – Tecnologia', 'Tecnologia da Informação', 'Bom'),
  b('0013001', 'Notebook 14 polegadas', 'Almoxarifado', 'Almoxarifado', 'Novo'),
  b('0013002', 'Armário de aço 2 portas', 'Arquivo', 'Gestão Documental', 'Bom'),
  b('0013003', 'Arquivo de aço 4 gavetas', 'Arquivo', 'Gestão Documental', 'Regular'),
  b('0014010', 'Impressora multifuncional', 'Sala 101 – Protocolo', 'Protocolo Geral', 'Bom'),
  b('0014011', 'Projetor multimídia', 'Auditório', 'Comunicação Social', 'Bom'),
  b('0015200', 'Longarina 3 lugares', 'Recepção', 'Atendimento ao Público', 'Regular'),
];
