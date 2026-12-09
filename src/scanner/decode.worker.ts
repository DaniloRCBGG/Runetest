/// <reference lib="webworker" />
import { criarLeitores, decodificarImagem, girar90, paraCinza } from './decoders';
import { criarDetectorNativo } from './native';
import type { MensagemDoWorker, PedidoDecodificar } from './protocol';

declare const self: DedicatedWorkerGlobalScope;

const leitores = criarLeitores();
const nativoPronto = criarDetectorNativo(self);

nativoPronto.then((nativo) => {
  self.postMessage({ tipo: 'pronto', nativo: !!nativo } satisfies MensagemDoWorker);
});

self.onmessage = async (e: MessageEvent<PedidoDecodificar>) => {
  const { id, rgba, largura, altura, girar } = e.data;
  const t0 = performance.now();
  const pixels = new Uint8ClampedArray(rgba);
  const cinza = paraCinza(pixels, largura, altura);

  const leituras = decodificarImagem(cinza, leitores);
  if (girar) leituras.push(...decodificarImagem(girar90(cinza), leitores));

  const nativo = await nativoPronto;
  if (nativo) leituras.push(...(await nativo(new ImageData(pixels, largura, altura))));

  self.postMessage({
    tipo: 'resultado',
    id,
    leituras,
    ms: Math.round(performance.now() - t0),
  } satisfies MensagemDoWorker);
};
