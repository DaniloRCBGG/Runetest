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

/** Vibração curta e bip, quando o aparelho suporta. */
export function avisarLeitura() {
  try {
    navigator.vibrate?.(60);
  } catch {
    /* iOS não tem vibrate */
  }
  if (!audio || audio.state !== 'running') return;
  const osc = audio.createOscillator();
  const vol = audio.createGain();
  osc.type = 'square';
  osc.frequency.value = 1760;
  vol.gain.setValueAtTime(0.08, audio.currentTime);
  vol.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.09);
  osc.connect(vol).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.1);
}
