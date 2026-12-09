import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef } from 'react';
import { Camera, Flashlight, FlashlightOff, ImageUp, RotateCcw, ScanBarcode, Square, TriangleAlert } from 'lucide-react';
import { db, buscarBem } from '../data/db';
import { useScanner } from '../scanner/useScanner';
import { MIRA } from '../scanner/frame';
import { Placa } from '../components/Placa';
import { DigitarNumero } from '../components/DigitarNumero';
import { irPara, linkBem } from '../router';

export function TelaLeitor() {
  const s = useScanner();
  const listaRef = useRef<HTMLElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const ativo = s.estado === 'lendo' || s.estado === 'abrindo';

  const bens = useLiveQuery(() => Promise.all(s.candidatos.map((c) => buscarBem(db, c.texto))), [s.candidatos]);
  // Cadastrados primeiro (mais provável de ser o certo); a ordem de leitura vale dentro de cada grupo.
  const lista = s.candidatos.map((c, i) => ({ c, bem: bens?.[i] })).sort((a, b) => Number(!!b.bem) - Number(!!a.bem));

  useEffect(() => {
    if (s.candidatos.length) listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [s.candidatos]);

  return (
    <div className="leitor-tela">
      <header className="titulo-tela">
        <h1>Ler etiqueta</h1>
        <p className="nota">Deixe o código de barras dentro da faixa. O app junta as leituras de vários decodificadores.</p>
      </header>

      <div className={`leitor${ativo ? ' ativo' : ''}`}>
        <video ref={s.videoRef} playsInline muted hidden={!ativo} />
        {s.fotoUrl && !ativo && <img src={s.fotoUrl} alt="Foto da etiqueta" />}
        {ativo && (
          <div
            className="mira"
            style={{
              left: `${MIRA.esquerda * 100}%`,
              right: `${MIRA.direita * 100}%`,
              top: `${MIRA.topo * 100}%`,
              bottom: `${MIRA.base * 100}%`,
            }}
          >
            <span className="mira-linha" />
          </div>
        )}
        {!ativo && !s.fotoUrl && (
          <div className="leitor-vazio">
            <span className="leitor-vazio-icone">
              <ScanBarcode size={40} strokeWidth={1.6} />
            </span>
            <p>Toque em “Ler com a câmera” e aponte para o código de barras da etiqueta.</p>
          </div>
        )}
        {s.mensagem && (
          <div className="leitor-msg" role="status">
            <span className="pulso" aria-hidden="true" /> {s.mensagem}
          </div>
        )}
        {s.estado === 'lendo' && s.lanterna.disponivel && (
          <button className="btn lanterna" onClick={s.alternarLanterna} aria-pressed={s.lanterna.ligada}>
            {s.lanterna.ligada ? <FlashlightOff size={18} /> : <Flashlight size={18} />}
            {s.lanterna.ligada ? 'Apagar' : 'Lanterna'}
          </button>
        )}
      </div>

      <div className="linha controles">
        {ativo ? (
          <button className="btn" onClick={s.parar}>
            <Square size={16} /> Parar
          </button>
        ) : (
          <button className="btn pri grande" onClick={s.iniciar}>
            {s.candidatos.length || s.fotoUrl ? <RotateCcw size={20} /> : <Camera size={20} />}
            {s.candidatos.length || s.fotoUrl ? 'Ler outra etiqueta' : 'Ler com a câmera'}
          </button>
        )}
        <button className="btn grande" onClick={() => arquivoRef.current?.click()} disabled={s.estado === 'foto'}>
          <ImageUp size={20} /> Fotografar etiqueta
        </button>
        <input
          ref={arquivoRef}
          className="oculto"
          type="file"
          accept="image/*"
          capture="environment"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void s.lerFoto(f);
          }}
        />
      </div>

      {s.erro && (
        <p className="aviso" role="alert">
          <TriangleAlert size={18} /> {s.erro}
        </p>
      )}

      {s.candidatos.length > 0 && (
        <section ref={listaRef} className="bloco" aria-labelledby="hCand">
          <h2 id="hCand">Qual número confere com a etiqueta?</h2>
          <p className="nota">
            Compare com o número impresso abaixo do código de barras e toque em <b>Confere</b> no correto.
          </p>
          <div className="placas">
            {lista.map(({ c, bem }, i) => (
              <Placa key={c.texto} ordem={i} candidato={c} bem={bem} aoEscolher={() => irPara(linkBem(c.texto))} />
            ))}
          </div>
          <button className="btn fantasma" onClick={s.limpar}>
            Nenhum confere — limpar
          </button>
        </section>
      )}

      <DigitarNumero />
    </div>
  );
}
