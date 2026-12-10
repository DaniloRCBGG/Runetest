export type Estado = 'Novo' | 'Bom' | 'Regular' | 'Com avaria' | 'Não informado';

/** Tipo do bem: define o ícone e o holograma. */
export type Tipo =
  | 'cadeira-giratoria'
  | 'cadeira-fixa'
  | 'mesa-reta'
  | 'mesa-l'
  | 'mesa-circular'
  | 'resma'
  | 'toner'
  | 'caixa'
  | 'outro';

export interface Bem {
  /** Número de tombamento como está no cadastro (com zeros). */
  numero: string;
  /** chaveTombamento(numero), indexado para a busca. */
  chave: string;
  tipo: Tipo;
  descricao: string;
  sala: string;
  responsavel: string;
  estado: Estado;
  /** Encontrado em campo sem estar no cadastro oficial. */
  semCadastro?: boolean;
  /** Foto principal do bem (id na tabela fotos). Sem foto, mostra o holograma. */
  fotoCapa?: number;
}

/** Foto real de um bem: estado, cor, se bate com a descrição. */
export interface FotoBem {
  id?: number;
  numero: string;
  quando: number;
  /** JPEG reduzido (lado maior até 1600 px). */
  imagem: Blob;
  /** JPEG pequeno para listas e cartões. */
  miniatura: Blob;
  largura: number;
  altura: number;
}

export type Acao =
  | 'Conferência'
  | 'Transferência'
  | 'Avaria'
  | 'Sem cadastro'
  | 'Incorporação'
  | 'Despacho'
  | 'Devolução'
  | 'Foto';

export interface Movimentacao {
  id?: number;
  /** Data/hora em milissegundos (Date.now()). */
  quando: number;
  numero: string;
  chave: string;
  acao: Acao;
  /** Local do bem antes da ação. */
  origem: string;
  /** Local depois da ação (só muda na transferência). */
  destino: string;
  /** Descrição do bem no momento da ação. */
  descricao: string;
  observacao?: string;
}

/* ---------- Almoxarifado ---------- */

/** Material de consumo do catálogo do almoxarifado (controlado por quantidade). */
export interface Material {
  codigo: string;
  nome: string;
  /** Unidade de fornecimento: resma, caixa, cartucho… */
  unidade: string;
  /** Define o ícone e o holograma. */
  tipo: Tipo;
  estoqueMinimo: number;
  saldo: number;
  /** Custo médio ponderado, em centavos. */
  custoMedio: number;
  localizacao: string;
}

export interface Fornecedor {
  /** Só dígitos. */
  cnpj: string;
  razaoSocial: string;
  contato?: string;
  telefone?: string;
  email?: string;
  /** Quando foi cadastrado. */
  desde: number;
}

export interface Servidor {
  matricula: string;
  nome: string;
  setor: string;
  sala: string;
}

export type ItemEntrada =
  | { kind: 'consumo'; codigo: string; nome: string; unidade: string; quantidade: number; valorUnitario: number }
  | {
      kind: 'permanente';
      descricao: string;
      tipo: Tipo;
      quantidade: number;
      valorUnitario: number;
      /** Gerados no recebimento definitivo. */
      tombamentos?: string[];
    };

export type StatusEntrada = 'aguardando' | 'definitivo' | 'recusado';

/** Nota de recebimento: uma leva de produtos de um fornecedor. */
export interface Entrada {
  id: string;
  criadaEm: number;
  fornecedorCnpj: string;
  fornecedorNome: string;
  notaFiscal: string;
  empenho: string;
  itens: ItemEntrada[];
  status: StatusEntrada;
  recebidoPor: string;
  atestadoEm?: number;
  atestadoPor?: string;
  recusadoEm?: number;
  motivoRecusa?: string;
  observacao?: string;
}

export type ItemDespacho =
  | { kind: 'consumo'; codigo: string; nome: string; unidade: string; quantidade: number; custoMedio: number }
  | {
      kind: 'permanente';
      numero: string;
      descricao: string;
      tipo: Tipo;
      /** Como a etiqueta foi conferida antes do despacho. */
      conferido?: { quando: number; via: 'leitura' | 'foto' | 'digitado'; lido: string };
    };

export type StatusDespacho = 'transito' | 'recebido' | 'cancelado';

/** Guia de remessa: saída do almoxarifado para um servidor. */
export interface Despacho {
  id: string;
  quando: number;
  /** Cópia dos dados do servidor no momento do despacho. */
  servidor: Servidor;
  itens: ItemDespacho[];
  status: StatusDespacho;
  despachadoPor: string;
  observacao?: string;
  recebidoEm?: number;
  canceladoEm?: number;
  motivoCancelamento?: string;
}

export type TipoMovEstoque = 'Implantação' | 'Entrada' | 'Saída' | 'Estorno';

/** Linha da ficha de estoque (kardex) de um material. */
export interface MovEstoque {
  id?: number;
  quando: number;
  codigo: string;
  nome: string;
  tipo: TipoMovEstoque;
  quantidade: number;
  /** Centavos. */
  valorUnitario: number;
  saldoApos: number;
  custoMedioApos: number;
  /** GR-…, ENT-… ou "Implantação". */
  documento: string;
  /** Fornecedor ou servidor/setor. */
  contraparte: string;
}
