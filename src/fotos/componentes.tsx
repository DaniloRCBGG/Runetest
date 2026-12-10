import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Box, Camera, ChevronLeft, ChevronRight, ImageIcon, LoaderCircle, Star, Trash2, X } from 'lucide-react';
import { db } from '../data/db';
import { TIPOS } from '../data/tipos';
import type { Bem, FotoBem, Tipo } from '../data/types';
import { Holograma } from '../holograma/Holograma';
import { IconeTipo } from '../components/IconeTipo';
import { BotoesImagem } from '../components/BotoesImagem';
import { adicionarFoto, definirCapa, fotosDoBem, MAX_FOTOS_POR_BEM, removerFoto } from './fotos';
import { pedirArmazenamentoPersistente, prepararFoto } from './imagem';

/* ---------- URLs das imagens (criadas uma vez por foto) ---------- */

const urls = new Map<string, string>();
function urlDe(f: FotoBem, tamanho: 'mini' | 'grande'): string {
  const k = `${f.id}-${tamanho}`;
  let u = urls.get(k);
  if (!u) {
    u = URL.createObjectURL(tamanho === 'mini' ? f.miniatura : f.imagem);
    urls.set(k, u);
  }
  return u;
}
function esquecer(id: number) {
  for (const t of ['mini', 'grande']) {
    const k = `${id}-${t}`;
    const u = urls.get(k);
    if (u) URL.revokeObjectURL(u);
    urls.delete(k);
  }
}

/** Foto pelo id: undefined carregando, null sem foto. */
function useFoto(id: number | undefined) {
  return useLiveQuery(async () => (id === undefined ? null : ((await db.fotos.get(id)) ?? null)), [id]);
}

const fmtQuando = (ms: number) =>
  new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/* ---------- miniatura ---------- */

/**
 * Miniatura da foto principal do bem; sem foto, o ícone do tipo.
 * Com `ampliar`, toca para ver a foto grande (comparar cor, estado…).
 */
export function MiniFoto({ bem, ampliar = false, classe = '' }: { bem: Pick<Bem, 'numero' | 'descricao' | 'tipo' | 'fotoCapa'>; ampliar?: boolean; classe?: string }) {
  const f = useFoto(bem.fotoCapa);
  const [aberto, setAberto] = useState(false);
  if (!f)
    return (
      <span className={`mat-icone ${classe}`} aria-hidden="true">
        <IconeTipo tipo={bem.tipo} size={20} />
      </span>
    );
  const img = <img className="mini-foto-img" src={urlDe(f, 'mini')} alt={ampliar ? '' : `Foto: ${bem.descricao}`} loading="lazy" decoding="async" />;
  if (!ampliar) return <span className={`mini-foto ${classe}`}>{img}</span>;
  return (
    <>
      <button
        type="button"
        className={`mini-foto mini-foto-btn ${classe}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setAberto(true);
        }}
        aria-label={`Ver foto de ${bem.descricao} (${bem.numero})`}
      >
        {img}
      </button>
      {aberto && <VisorFoto bem={bem} inicial={f.id} aoFechar={() => setAberto(false)} />}
    </>
  );
}

/* ---------- palco: foto real ou holograma ---------- */

/**
 * No lugar do holograma: a foto principal, quando o bem tem. Dá para
 * alternar para o holograma, e tocar na foto abre em tela cheia.
 */
export function PalcoBem({ bem, tipo, numero, legenda }: { bem: Bem | null | undefined; tipo: Tipo; numero: string; legenda?: string }) {
  const f = useFoto(bem?.fotoCapa);
  const [modo, setModo] = useState<'foto' | 'holo'>('foto');
  const [aberto, setAberto] = useState(false);
  const temFoto = !!(bem && f);
  const mostrarFoto = temFoto && modo === 'foto';

  return (
    <div className="palco-bem">
      {mostrarFoto ? (
        <button type="button" className="holo foto-palco" onClick={() => setAberto(true)} aria-label={`Foto de ${bem.descricao}. Toque para ampliar`}>
          <img src={urlDe(f, 'grande')} alt="" decoding="async" />
          <span className="holo-hud" aria-hidden="true">
            <span className="holo-canto tl" />
            <span className="holo-canto tr" />
            <span className="holo-canto bl" />
            <span className="holo-canto br" />
            <span className="holo-topo">
              <span className="holo-tag">
                <Camera size={14} /> Foto real
              </span>
              {legenda && <span className="holo-legenda">{legenda}</span>}
            </span>
            <span className="holo-base">
              <span className="holo-num">{numero}</span>
              <span className="holo-dica">{new Date(f.quando).toLocaleDateString('pt-BR')}</span>
            </span>
          </span>
        </button>
      ) : (
        <Holograma tipo={tipo} numero={numero} legenda={legenda} />
      )}
      {temFoto && (
        <div className="segmento palco-modo" role="group" aria-label="Mostrar">
          <button type="button" aria-pressed={modo === 'foto'} onClick={() => setModo('foto')}>
            <ImageIcon size={15} /> Foto
          </button>
          <button type="button" aria-pressed={modo === 'holo'} onClick={() => setModo('holo')}>
            <Box size={15} /> Holograma
          </button>
        </div>
      )}
      {aberto && bem && f && <VisorFoto bem={bem} inicial={f.id} aoFechar={() => setAberto(false)} />}
    </div>
  );
}

/* ---------- galeria da ficha do bem ---------- */

export function FotosDoBem({ bem }: { bem: Bem }) {
  const fotos = useLiveQuery(() => fotosDoBem(db, bem), [bem.numero, bem.fotoCapa]);
  const [processando, setProcessando] = useState(false);
  const [aberta, setAberta] = useState<number | undefined>();
  const cheio = (fotos?.length ?? 0) >= MAX_FOTOS_POR_BEM;

  async function adicionar(arquivo: File) {
    setProcessando(true);
    try {
      const preparada = await prepararFoto(arquivo);
      const nova = await adicionarFoto(db, bem.numero, preparada);
      pedirArmazenamentoPersistente();
      toast.success(fotos?.length ? 'Foto adicionada' : 'Primeira foto vinculada ao bem', {
        description: fotos?.length ? `${bem.numero} · ${fotos.length + 1} fotos` : `${bem.numero} agora aparece com a foto real no lugar do holograma`,
      });
      return nova;
    } catch (e) {
      toast.error('Não foi possível salvar a foto', { description: (e as Error).message });
    } finally {
      setProcessando(false);
    }
  }

  return (
    <section className="bloco fotos-bem" aria-labelledby="hFotos">
      <div className="linha entre">
        <h2 id="hFotos">
          Fotos do bem {fotos && fotos.length > 0 && <span className="chip-n">{fotos.length}</span>}
        </h2>
      </div>
      <p className="nota">
        {fotos?.length
          ? 'Toque numa foto para ampliar, escolher a principal ou excluir.'
          : 'Ainda sem foto: o app mostra o holograma do tipo. Fotografe o bem para registrar estado, cor e conferir se bate com a descrição.'}
      </p>
      {fotos && fotos.length > 0 && (
        <ul className="fotos-grade">
          {fotos.map((f) => (
            <li key={f.id}>
              <button type="button" className="foto-thumb" onClick={() => setAberta(f.id)} aria-label={`Abrir foto de ${fmtQuando(f.quando)}`}>
                <img src={urlDe(f, 'mini')} alt="" loading="lazy" decoding="async" />
                {f.id === bem.fotoCapa && (
                  <span className="foto-principal">
                    <Star size={11} fill="currentColor" /> principal
                  </span>
                )}
              </button>
            </li>
          ))}
          {processando && (
            <li>
              <span className="foto-thumb foto-processando" role="status">
                <LoaderCircle size={22} className="gira" /> salvando…
              </span>
            </li>
          )}
        </ul>
      )}
      {!fotos?.length && processando && (
        <p className="nota" role="status">
          <LoaderCircle size={16} className="gira" /> Salvando a foto…
        </p>
      )}
      <div className="linha controles">
        <BotoesImagem
          classe={fotos?.length ? 'btn' : 'btn pri'}
          fotografar={fotos?.length ? 'Tirar outra foto' : 'Fotografar o bem'}
          desabilitado={processando || cheio}
          marca="foto-bem"
          aoEscolher={(f) => void adicionar(f)}
        />
      </div>
      {cheio && <p className="nota">Limite de {MAX_FOTOS_POR_BEM} fotos por bem. Exclua uma para adicionar outra.</p>}
      {aberta !== undefined && <VisorFoto bem={bem} inicial={aberta} editavel aoFechar={() => setAberta(undefined)} />}
    </section>
  );
}

/* ---------- visor em tela cheia ---------- */

export function VisorFoto({
  bem,
  inicial,
  editavel = false,
  aoFechar,
}: {
  bem: Pick<Bem, 'numero' | 'descricao' | 'tipo' | 'fotoCapa'>;
  inicial?: number;
  editavel?: boolean;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const fotos = useLiveQuery(() => fotosDoBem(db, bem), [bem.numero, bem.fotoCapa]);
  const [atualId, setAtualId] = useState(inicial);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const i = Math.max(0, fotos?.findIndex((f) => f.id === atualId) ?? 0);
  const f = fotos?.[i];
  useEffect(() => {
    // A foto mostrada foi excluída e não sobrou nenhuma: fecha.
    if (fotos && !fotos.length) aoFechar();
  }, [fotos, aoFechar]);

  function ir(delta: number) {
    if (!fotos?.length) return;
    setConfirmando(false);
    setAtualId(fotos[(i + delta + fotos.length) % fotos.length].id);
  }

  return (
    <dialog
      ref={ref}
      className="visor"
      aria-label={`Fotos de ${bem.descricao}`}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') ir(1);
        if (e.key === 'ArrowLeft') ir(-1);
      }}
    >
      <div className="visor-topo">
        <span>
          <strong>{bem.descricao}</strong>
          <span className="mono">{bem.numero}</span>
        </span>
        <button type="button" className="btn fantasma visor-fechar" onClick={() => ref.current?.close()} aria-label="Fechar" autoFocus>
          <X size={22} />
        </button>
      </div>
      <div className="visor-imagem">
        {f ? <img src={urlDe(f, 'grande')} alt={`Foto de ${bem.descricao}, ${fmtQuando(f.quando)}`} /> : <LoaderCircle size={30} className="gira" />}
        {fotos && fotos.length > 1 && (
          <>
            <button type="button" className="visor-nav ant" onClick={() => ir(-1)} aria-label="Foto anterior">
              <ChevronLeft size={26} />
            </button>
            <button type="button" className="visor-nav prox" onClick={() => ir(1)} aria-label="Próxima foto">
              <ChevronRight size={26} />
            </button>
          </>
        )}
      </div>
      {f && (
        <div className="visor-base">
          <span className="visor-info">
            {f.id === bem.fotoCapa && (
              <span className="selo selo-bom">
                <Star size={12} fill="currentColor" /> principal
              </span>
            )}
            {fmtQuando(f.quando)}
            {fotos && fotos.length > 1 && (
              <span className="nota">
                {' '}
                · {i + 1} de {fotos.length}
              </span>
            )}
          </span>
          {editavel && (
            <span className="linha">
              {f.id !== bem.fotoCapa && (
                <button
                  type="button"
                  className="btn"
                  onClick={async () => {
                    await definirCapa(db, bem.numero, f.id!);
                    toast.success('Foto principal trocada', { description: `${TIPOS[bem.tipo].nome} ${bem.numero}` });
                  }}
                >
                  <Star size={17} /> Usar como principal
                </button>
              )}
              {confirmando ? (
                <button
                  type="button"
                  className="btn alerta"
                  onClick={async () => {
                    const id = f.id!;
                    setConfirmando(false);
                    const proxima = fotos && fotos.length > 1 ? fotos[(i + 1) % fotos.length].id : undefined;
                    await removerFoto(db, id);
                    esquecer(id);
                    setAtualId(proxima);
                    toast('Foto excluída', { description: bem.numero });
                  }}
                >
                  <Trash2 size={17} /> Confirmar exclusão
                </button>
              ) : (
                <button type="button" className="btn fantasma" onClick={() => setConfirmando(true)}>
                  <Trash2 size={17} /> Excluir
                </button>
              )}
            </span>
          )}
        </div>
      )}
    </dialog>
  );
}
