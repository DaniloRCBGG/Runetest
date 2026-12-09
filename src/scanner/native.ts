import type { Leitura } from './candidates';

// Tipos mínimos da Barcode Detection API (ainda não estão no lib.dom do TypeScript).
interface CodigoDetectado {
  rawValue: string;
  format: string;
}
interface DetectorNativo {
  detect(fonte: ImageBitmapSource): Promise<CodigoDetectado[]>;
}
interface ConstrutorDetector {
  new (opcoes?: { formats: string[] }): DetectorNativo;
  getSupportedFormats(): Promise<string[]>;
}

export type DetectarNativo = (fonte: ImageBitmapSource) => Promise<Leitura[]>;

/**
 * BarcodeDetector do navegador (Chrome/Edge no Android, alguns desktops).
 * Funciona tanto na página quanto no worker. Devolve null se não existir.
 */
export async function criarDetectorNativo(escopo: object = globalThis): Promise<DetectarNativo | null> {
  const BD = (escopo as { BarcodeDetector?: ConstrutorDetector }).BarcodeDetector;
  if (!BD) return null;
  try {
    const formatos = await BD.getSupportedFormats();
    if (!formatos.length) return null;
    const det = new BD({ formats: formatos });
    return async (fonte) => {
      try {
        const r = await det.detect(fonte);
        return r.map((c) => ({ texto: c.rawValue, decodificador: `Leitor nativo (${c.format})` }));
      } catch {
        return [];
      }
    };
  } catch {
    return null;
  }
}
