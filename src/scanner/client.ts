import type { Leitura } from './candidates';
import { criarDetectorNativo, type DetectarNativo } from './native';
import type { MensagemDoWorker, PedidoDecodificar } from './protocol';

/**
 * Fala com o worker de decodificação. Um pedido por vez: enquanto o worker
 * está ocupado, `ocupado` fica true e o leitor ao vivo pula o quadro
 * (o vídeo continua fluido, só se decodifica com menos frequência).
 */
export class ClienteDecodificador {
  private worker: Worker;
  private seq = 0;
  private pendentes = new Map<number, (l: Leitura[]) => void>();
  private nativoNaPagina: Promise<DetectarNativo | null>;
  ocupado = false;
  ultimoMs = 0;

  constructor() {
    this.worker = new Worker(new URL('./decode.worker.ts', import.meta.url), { type: 'module' });
    let avisar: (nativoNoWorker: boolean) => void = () => {};
    const pronto = new Promise<boolean>((r) => (avisar = r));
    this.worker.onmessage = (e: MessageEvent<MensagemDoWorker>) => {
      const m = e.data;
      if (m.tipo === 'pronto') return avisar(m.nativo);
      this.ultimoMs = m.ms;
      this.pendentes.get(m.id)?.(m.leituras);
      this.pendentes.delete(m.id);
    };
    // Se o navegador não expõe BarcodeDetector no worker, usa o da página.
    this.nativoNaPagina = pronto.then((noWorker) => (noWorker ? null : criarDetectorNativo()));
  }

  async decodificar(img: ImageData, girar = false): Promise<Leitura[]> {
    this.ocupado = true;
    try {
      const nativo = await this.nativoNaPagina;
      const daPagina = nativo ? await nativo(img) : [];
      const id = ++this.seq;
      const doWorker = new Promise<Leitura[]>((r) => this.pendentes.set(id, r));
      const pedido: PedidoDecodificar = { id, rgba: img.data.buffer as ArrayBuffer, largura: img.width, altura: img.height, girar };
      this.worker.postMessage(pedido, [pedido.rgba]);
      return [...daPagina, ...(await doWorker)];
    } finally {
      this.ocupado = false;
    }
  }

  encerrar() {
    this.worker.terminate();
    for (const r of this.pendentes.values()) r([]);
    this.pendentes.clear();
  }
}
