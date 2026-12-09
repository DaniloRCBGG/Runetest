import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef } from 'react';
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
  const lista = s.candidatos
    .map((c, i) => ({ c, bem: bens?.[i] }))
    .sort((a, b) => Number(!!b.bem) - Number(!!a.bem));

  useEffect(() => {
    if (s.candidatos.length) listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [s.candidatos]);

  return (
    <>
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
            <svg viewBox="0 0 64 40" aria-hidden="true">
              <path d="M6 6v28M11 6v28M15 6v28M21 6v28M24 6v28M30 6v28M35 6v28M38 6v28M44 6v28M49 6v28M53 6v28M58 6v28" />
            </svg>
            <p>Aponte a câmera para o código de barras da etiqueta, deixando o código dentro da faixa.</p>
          </div>
        )}
        {s.mensagem && (
          <div className="leitor-msg" role="status">
            {s.mensagem}
          </div>
        )}
        {s.estado === 'lendo' && s.lanterna.disponivel && (
          <button className="btn lanterna" onClick={s.alternarLanterna} aria-pressed={s.lanterna.ligada}>
            {s.lanterna.ligada ? 'Apagar luz' : 'Lanterna'}
          </button>
        )}
      </div>

      <div className="linha controles">
        {ativo ? (
          <button className="btn" onClick={s.parar}>
            Parar
          </button>
        ) : (
          <button className="btn pri" onClick={s.iniciar}>
            {s.candidatos.length || s.fotoUrl ? 'Ler outra etiqueta' : 'Ler com a câmera'}
          </button>
        )}
        <button className="btn" onClick={() => arquivoRef.current?.click()} disabled={s.estado === 'foto'}>
          Fotografar etiqueta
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
          {s.erro}
        </p>
      )}

      {s.candidatos.length > 0 && (
        <section ref={listaRef} aria-labelledby="hCand">
          <h2 id="hCand">Qual número confere com a etiqueta?</h2>
          <p className="nota">
            Compare com o número impresso abaixo do código de barras e toque em <b>Confere</b> no correto.
          </p>
          <div className="placas">
            {lista.map(({ c, bem }) => (
              <Placa key={c.texto} candidato={c} bem={bem} aoEscolher={() => irPara(linkBem(c.texto))} />
            ))}
          </div>
          <button className="btn link" onClick={s.limpar}>
            Nenhum confere — limpar
          </button>
        </section>
      )}

      <DigitarNumero />
    </>
  );
}
