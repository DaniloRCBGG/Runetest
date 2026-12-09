import type { Leitura } from './candidates';

export interface PedidoDecodificar {
  id: number;
  rgba: ArrayBuffer;
  largura: number;
  altura: number;
  /** Tentar também a imagem girada 90° (fotos). */
  girar: boolean;
}

export type MensagemDoWorker =
  | { tipo: 'pronto'; nativo: boolean }
  | { tipo: 'resultado'; id: number; leituras: Leitura[]; ms: number };
