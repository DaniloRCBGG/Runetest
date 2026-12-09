import { useCallback, useEffect, useRef, useState } from 'react';
import { JanelaDeLeitura, type Candidato } from './candidates';
import { ClienteDecodificador } from './client';
import { escalaMaxima, recorteDaMira } from './frame';
import { avisarLeitura, prepararSom } from './feedback';

export type EstadoLeitor = 'parado' | 'abrindo' | 'lendo' | 'foto';

const INTERVALO_MS = 150;
const JANELA_MS = 800;
/** Largura máxima do recorte enviado ao worker (px). */
const MAX_RECORTE = 1280;
/** Tamanhos tentados para fotos (lado maior), do mais detalhado ao mais leve. */
const TAMANHOS_FOTO = [1800, 1000];

// Guarda a última leitura para quem volta da tela do bem para a lista.
let ultimosCandidatos: Candidato[] = [];

function mensagemDeErro(e: unknown): string {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    return 'A câmera só abre em página segura (HTTPS). Use “Fotografar etiqueta” ou abra o endereço https.';
  const nome = (e as { name?: string })?.name;
  if (nome === 'NotAllowedError') return 'Permissão da câmera negada. Libere a câmera nas configurações do navegador.';
  if (nome === 'NotFoundError' || nome === 'OverconstrainedError') return 'Nenhuma câmera encontrada neste aparelho.';
  if (nome === 'NotReadableError') return 'A câmera está em uso por outro aplicativo.';
  return 'Não foi possível abrir a câmera. Use “Fotografar etiqueta”.';
}

function carregarImagem(arquivo: File): Promise<HTMLImageElement> {
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => falha(new Error('Não foi possível abrir a foto.'));
    img.src = URL.createObjectURL(arquivo);
  });
}

/**
 * @param lembrar guarda a última leitura para quem volta à tela do leitor;
 *   telas que só usam a leitura na hora (conferência) passam false.
 */
export function useScanner({ lembrar = true }: { lembrar?: boolean } = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const clienteRef = useRef<ClienteDecodificador | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const janelaRef = useRef<JanelaDeLeitura | null>(null);

  const [estado, setEstado] = useState<EstadoLeitor>('parado');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [candidatos, setCandidatos] = useState<Candidato[]>(lembrar ? ultimosCandidatos : []);
  const [fotoUrl, setFotoUrl] = useState<string | null>(null);
  const [lanterna, setLanterna] = useState<{ disponivel: boolean; ligada: boolean }>({ disponivel: false, ligada: false });
  const [leiturasNaJanela, setLeiturasNaJanela] = useState(0);

  useEffect(() => {
    clienteRef.current = new ClienteDecodificador();
    canvasRef.current = document.createElement('canvas');
    return () => {
      pararCamera();
      clienteRef.current?.encerrar();
      clienteRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const publicar = useCallback(
    (c: Candidato[]) => {
      if (lembrar) ultimosCandidatos = c;
      setCandidatos(c);
    },
    [lembrar],
  );

  function pararCamera() {
    window.clearTimeout(timerRef.current);
    timerRef.current = undefined;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setLanterna({ disponivel: false, ligada: false });
  }

  const parar = useCallback(() => {
    pararCamera();
    janelaRef.current = null;
    setEstado('parado');
    setMensagem('');
  }, []);

  function capturarRecorte(): ImageData | null {
    const v = videoRef.current;
    const cv = canvasRef.current;
    if (!v || !cv || !v.videoWidth) return null;
    const caixa = v.getBoundingClientRect();
    const r = recorteDaMira(v.videoWidth, v.videoHeight, caixa.width || v.videoWidth, caixa.height || v.videoHeight);
    if (r.largura < 8 || r.altura < 8) return null;
    const { largura, altura } = escalaMaxima(r.largura, r.altura, MAX_RECORTE);
    cv.width = largura;
    cv.height = altura;
    const ctx = cv.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(v, r.x, r.y, r.largura, r.altura, 0, 0, largura, altura);
    return ctx.getImageData(0, 0, largura, altura);
  }

  const passo = useCallback(async () => {
    const janela = janelaRef.current;
    const cliente = clienteRef.current;
    if (!janela || !cliente || !streamRef.current) return;

    if (janela.encerrada(performance.now())) {
      const c = janela.candidatos();
      pararCamera();
      janelaRef.current = null;
      setEstado('parado');
      setMensagem('');
      publicar(c);
      return;
    }
    timerRef.current = window.setTimeout(passo, INTERVALO_MS);

    if (cliente.ocupado) return; // worker ainda no quadro anterior: pula este
    const img = capturarRecorte();
    if (!img) return;
    const leituras = await cliente.decodificar(img);
    if (janelaRef.current !== janela) return; // parou enquanto decodificava
    if (janela.adicionar(leituras, performance.now())) {
      avisarLeitura();
      setMensagem('Lido! Juntando leituras…');
    }
    if (leituras.length) setLeiturasNaJanela((n) => n + leituras.length);
  }, [publicar]);

  const iniciar = useCallback(async () => {
    prepararSom();
    pararCamera();
    setErro('');
    setFotoUrl(null);
    publicar([]);
    setLeiturasNaJanela(0);
    setEstado('abrindo');
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('inseguro');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      streamRef.current = stream;
      const trilha = stream.getVideoTracks()[0];
      // Foco contínuo e lanterna, quando o aparelho permite.
      const cap = (trilha.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean; focusMode?: string[] };
      if (cap.focusMode?.includes('continuous'))
        trilha.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {});
      setLanterna({ disponivel: !!cap.torch, ligada: false });

      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      janelaRef.current = new JanelaDeLeitura(JANELA_MS);
      setEstado('lendo');
      setMensagem('Procurando código…');
      passo();
    } catch (e) {
      pararCamera();
      setEstado('parado');
      setMensagem('');
      setErro(mensagemDeErro(e));
    }
  }, [passo, publicar]);

  const alternarLanterna = useCallback(async () => {
    const trilha = streamRef.current?.getVideoTracks()[0];
    if (!trilha) return;
    const ligar = !lanterna.ligada;
    try {
      await trilha.applyConstraints({ advanced: [{ torch: ligar } as MediaTrackConstraintSet] });
      setLanterna({ disponivel: true, ligada: ligar });
    } catch {
      setLanterna({ disponivel: false, ligada: false });
    }
  }, [lanterna.ligada]);

  const lerFoto = useCallback(
    async (arquivo: File) => {
      prepararSom();
      pararCamera();
      janelaRef.current = null;
      setErro('');
      publicar([]);
      setEstado('foto');
      setMensagem('Decodificando a foto…');
      try {
        const img = await carregarImagem(arquivo);
        setFotoUrl((antiga) => {
          if (antiga) URL.revokeObjectURL(antiga);
          return img.src;
        });
        const cliente = clienteRef.current!;
        const cv = canvasRef.current!;
        const janela = new JanelaDeLeitura(0);
        for (const max of TAMANHOS_FOTO) {
          const { largura, altura } = escalaMaxima(img.naturalWidth, img.naturalHeight, max);
          cv.width = largura;
          cv.height = altura;
          const ctx = cv.getContext('2d', { willReadFrequently: true })!;
          ctx.drawImage(img, 0, 0, largura, altura);
          // Foto: tenta a imagem como está e girada 90°.
          janela.adicionar(await cliente.decodificar(ctx.getImageData(0, 0, largura, altura), true), 0);
          if (janela.comecou) break;
        }
        const c = janela.candidatos();
        if (c.length) avisarLeitura();
        else setErro('Nenhum código lido na foto. Tente de mais perto, com a etiqueta reta e sem reflexo, ou digite o número.');
        publicar(c);
      } catch (e) {
        setErro((e as Error).message);
      } finally {
        setEstado('parado');
        setMensagem('');
      }
    },
    [publicar],
  );

  const limpar = useCallback(() => {
    publicar([]);
    setFotoUrl(null);
    setErro('');
  }, [publicar]);

  return {
    videoRef,
    estado,
    mensagem,
    erro,
    candidatos,
    fotoUrl,
    lanterna,
    leiturasNaJanela,
    iniciar,
    parar,
    lerFoto,
    alternarLanterna,
    limpar,
  };
}
