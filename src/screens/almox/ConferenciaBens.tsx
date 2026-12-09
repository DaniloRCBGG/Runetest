import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Camera,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleX,
  Flashlight,
  FlashlightOff,
  ImageUp,
  Keyboard,
  Plus,
  ScanBarcode,
  Square,
  TriangleAlert,
} from 'lucide-react';
import type { Bem } from '../../data/types';
import { SALA_ALMOX } from '../../data/seed';
import { useScanner } from '../../scanner/useScanner';
import { MIRA } from '../../scanner/frame';
import { avisarErro, avisarLeitura, prepararSom } from '../../scanner/feedback';
import { avaliarLeitura, NOME_VIA, type Conferencia, type ResultadoConferencia, type ViaConferencia } from '../../almox/conferencia';
import { IconeTipo } from '../../components/IconeTipo';

const fmtHora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

interface Props {
  /** Bens escolhidos para o despacho. */
  bens: Bem[];
  conferencias: Readonly<Record<string, Conferencia | undefined>>;
  /** Todo o cadastro, para dizer o que é um número lido fora do despacho. */
  cadastro: Bem[];
  aoConferir: (numero: string, c: Conferencia) => void;
  /** Inclui no despacho um bem do almoxarifado que foi lido (e já o confere). */
  aoIncluir: (bem: Bem, c: Conferencia) => void;
}

/**
 * Conferência por leitura: cada bem do despacho precisa ter a etiqueta de
 * tombamento lida (câmera ou foto) ou, se ilegível, o número digitado.
 */
export function ConferenciaBens({ bens, conferencias, cadastro, aoConferir, aoIncluir }: Props) {
  const s = useScanner({ lembrar: false });
  const reduzir = useReducedMotion();
  const arquivoRef = useRef<HTMLInputElement>(null);
  const viaRef = useRef<ViaConferencia>('leitura');
  const [resultado, setResultado] = useState<{ r: ResultadoConferencia; via: ViaConferencia; quando: number } | null>(null);
  const [digitado, setDigitado] = useState('');
  const ativo = s.estado === 'lendo' || s.estado === 'abrindo';

  const feitos = bens.filter((b) => conferencias[b.numero]).length;
  // Um “confere” some se o bem sair do despacho (a conferência foi descartada).
  const visivel = resultado && !(resultado.r.tipo === 'confere' && !conferencias[resultado.r.bem.numero]) ? resultado : null;
  const faltam = bens.length - feitos;

  // Os dados mais recentes para o efeito que trata cada leitura.
  const atual = useRef({ bens, conferencias, cadastro, aoConferir, faltam });
  atual.current = { bens, conferencias, cadastro, aoConferir, faltam };

  function tratar(lidos: string[], via: ViaConferencia) {
    const { bens, conferencias, cadastro, aoConferir } = atual.current;
    const conferidos = new Set(Object.keys(conferencias).filter((n) => conferencias[n]));
    const r = avaliarLeitura(lidos, bens, conferidos, cadastro);
    if (!r) return null;
    const quando = Date.now();
    setResultado({ r, via, quando });
    if (r.tipo === 'confere') {
      avisarLeitura();
      aoConferir(r.bem.numero, { quando, via, lido: r.lido });
    } else if (r.tipo !== 'repetido') {
      avisarErro();
    }
    return r;
  }

  // Cada leitura do leitor (câmera ou foto) é avaliada contra o despacho.
  useEffect(() => {
    if (!s.candidatos.length) return;
    const via = viaRef.current;
    const r = tratar(
      s.candidatos.map((c) => c.texto),
      via,
    );
    s.limpar();
    // Na câmera, segue para o próximo bem sozinho enquanto faltar algum.
    if (r?.tipo === 'confere' && via === 'leitura' && atual.current.faltam > 1) {
      const t = window.setTimeout(() => void s.iniciar(), 1100);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.candidatos]);

  function lerComCamera() {
    viaRef.current = 'leitura';
    setResultado(null);
    void s.iniciar();
  }

  function enviarDigitado(e: FormEvent) {
    e.preventDefault();
    prepararSom();
    if (tratar([digitado], 'digitado')?.tipo === 'confere') setDigitado('');
  }

  return (
    <div className="conferencia">
      <div className="conf-progresso" aria-live="polite">
        <span>
          <strong>
            {feitos} de {bens.length}
          </strong>{' '}
          {bens.length === 1 ? 'bem conferido' : 'bens conferidos'}
        </span>
        {faltam === 0 ? (
          <span className="selo selo-bom">
            <CircleCheck size={13} /> Tudo conferido
          </span>
        ) : (
          <span className="selo selo-regular">
            Falta{faltam > 1 ? 'm' : ''} {faltam}
          </span>
        )}
        <span className="conf-barra" aria-hidden="true">
          <span style={{ width: `${bens.length ? (feitos / bens.length) * 100 : 0}%` }} />
        </span>
      </div>

      <ul className="conf-lista">
        {bens.map((b) => {
          const c = conferencias[b.numero];
          return (
            <li key={b.numero} className={c ? 'conf-ok' : undefined}>
              {c ? <CircleCheck size={22} className="conf-status" aria-label="Conferido" /> : <CircleDashed size={22} className="conf-status" aria-label="Aguardando" />}
              <IconeTipo tipo={b.tipo} size={20} />
              <span className="item-corpo">
                <span className="item-nome">{b.descricao}</span>
                <span className="item-meta">
                  <span className="mono">{b.numero}</span> ·{' '}
                  {c ? (
                    <>
                      {c.via === 'digitado' ? 'digitado' : 'lido'} às {fmtHora(c.quando)}
                    </>
                  ) : (
                    'aguardando leitura da etiqueta'
                  )}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <div className={`leitor leitor-conf${ativo ? ' ativo' : ''}`} hidden={!ativo && !s.fotoUrl && faltam === 0}>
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
              <ScanBarcode size={30} strokeWidth={1.6} />
            </span>
            <p>{faltam ? 'Leia a etiqueta de tombamento de cada bem que vai no despacho.' : 'Todos os bens foram conferidos.'}</p>
          </div>
        )}
        {s.mensagem && (
          <div className="leitor-msg" role="status">
            <span className="pulso" aria-hidden="true" /> {s.mensagem}
          </div>
        )}
        {s.estado === 'lendo' && s.lanterna.disponivel && (
          <button type="button" className="btn lanterna" onClick={s.alternarLanterna} aria-pressed={s.lanterna.ligada}>
            {s.lanterna.ligada ? <FlashlightOff size={18} /> : <Flashlight size={18} />}
            {s.lanterna.ligada ? 'Apagar' : 'Lanterna'}
          </button>
        )}
      </div>

      <div className="linha controles">
        {ativo ? (
          <button type="button" className="btn" onClick={s.parar}>
            <Square size={16} /> Parar
          </button>
        ) : (
          <button type="button" className="btn pri" onClick={lerComCamera} disabled={!bens.length}>
            <Camera size={19} /> {feitos ? 'Ler próximo bem' : 'Ler etiqueta'}
          </button>
        )}
        <button type="button" className="btn" onClick={() => arquivoRef.current?.click()} disabled={!bens.length || s.estado === 'foto'}>
          <ImageUp size={19} /> Fotografar
        </button>
        <input
          ref={arquivoRef}
          className="oculto"
          type="file"
          accept="image/*"
          capture="environment"
          tabIndex={-1}
          aria-hidden="true"
          data-conferencia
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            viaRef.current = 'foto';
            setResultado(null);
            void s.lerFoto(f);
          }}
        />
      </div>

      {s.erro && (
        <p className="aviso" role="alert">
          <TriangleAlert size={18} /> {s.erro}
        </p>
      )}

      <AnimatePresence mode="popLayout">
        {visivel && (
          <motion.div
            key={visivel.quando}
            className={`conf-resultado conf-${visivel.r.tipo}`}
            role="status"
            initial={reduzir ? false : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduzir ? undefined : { opacity: 0 }}
          >
            <Resultado
              r={visivel.r}
              via={visivel.via}
              aoIncluir={(bem) => aoIncluir(bem, { quando: visivel.quando, via: visivel.via, lido: visivel.r.lido })}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <form className="conf-digitar" onSubmit={enviarDigitado}>
        <label htmlFor="iConfDigitado">
          <Keyboard size={16} /> Etiqueta ilegível? Digite o tombamento
        </label>
        <div className="linha">
          <input
            id="iConfDigitado"
            className="mono"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="done"
            placeholder="0012351"
            value={digitado}
            onChange={(e) => setDigitado(e.target.value)}
          />
          <button className="btn" type="submit" disabled={!digitado.trim() || !bens.length}>
            <CircleCheck size={18} /> Conferir
          </button>
        </div>
        <p className="nota">Fica registrado na guia que o número foi digitado, não lido.</p>
      </form>
    </div>
  );
}

function Resultado({ r, via, aoIncluir }: { r: ResultadoConferencia; via: ViaConferencia; aoIncluir: (b: Bem) => void }) {
  switch (r.tipo) {
    case 'confere':
      return (
        <>
          <CircleCheck size={24} />
          <span>
            <strong>{r.bem.numero} confere</strong>
            <span>
              {r.bem.descricao} · por {NOME_VIA[via]}
            </span>
          </span>
        </>
      );
    case 'repetido':
      return (
        <>
          <CircleAlert size={24} />
          <span>
            <strong>{r.bem.numero} já foi conferido</strong>
            <span>Leia a etiqueta de outro bem do despacho.</span>
          </span>
        </>
      );
    case 'fora':
      return (
        <>
          <CircleX size={24} />
          <span>
            <strong>{r.bem.numero} não faz parte deste despacho</strong>
            <span>
              {r.bem.descricao} · {r.bem.sala}
              {r.bem.sala !== SALA_ALMOX && ' (não está no almoxarifado)'}
            </span>
            {r.bem.sala === SALA_ALMOX && (
              <button type="button" className="btn pequeno" onClick={() => aoIncluir(r.bem)}>
                <Plus size={15} /> Incluir no despacho
              </button>
            )}
          </span>
        </>
      );
    case 'desconhecido':
      return (
        <>
          <CircleX size={24} />
          <span>
            <strong>“{r.lido}” não é um tombamento cadastrado</strong>
            <span>Confira se a etiqueta é de patrimônio ou digite o número impresso.</span>
          </span>
        </>
      );
  }
}
