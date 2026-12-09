export type Estado = 'Novo' | 'Bom' | 'Regular' | 'Com avaria' | 'Não informado';

export interface Bem {
  /** Número de tombamento como está no cadastro (com zeros). */
  numero: string;
  /** chaveTombamento(numero), indexado para a busca. */
  chave: string;
  descricao: string;
  sala: string;
  responsavel: string;
  estado: Estado;
  /** Encontrado em campo sem estar no cadastro oficial. */
  semCadastro?: boolean;
}

export type Acao = 'Conferência' | 'Transferência' | 'Avaria' | 'Sem cadastro';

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
