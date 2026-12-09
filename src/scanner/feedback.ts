let audio: AudioContext | null = null;

/** Chamar dentro de um toque do usuário: o navegador só libera som depois de um gesto. */
export function prepararSom() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    audio = null;
  }
}

function vibrar(padrao: number | number[]) {
  try {
    navigator.vibrate?.(padrao);
  } catch {
    /* iOS não tem vibrate */
  }
}

function bip(frequencia: number, inicio = 0, duracao = 0.09) {
  if (!audio || audio.state !== 'running') return;
  const t = audio.currentTime + inicio;
  const osc = audio.createOscillator();
  const vol = audio.createGain();
  osc.type = 'square';
  osc.frequency.value = frequencia;
  vol.gain.setValueAtTime(0.08, t);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
  osc.connect(vol).connect(audio.destination);
  osc.start(t);
  osc.stop(t + duracao + 0.01);
}

/** Vibração curta e bip, quando o aparelho suporta. */
export function avisarLeitura() {
  vibrar(60);
  bip(1760);
}

/** Dois bips graves e vibração dupla: a leitura não confere. */
export function avisarErro() {
  vibrar([90, 70, 90]);
  bip(330, 0, 0.12);
  bip(330, 0.18, 0.12);
}
