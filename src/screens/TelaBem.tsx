import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRightLeft, CircleCheck, History, PackagePlus, ScanBarcode, Search, Send, TriangleAlert } from 'lucide-react';
import {
  buscarBem,
  confirmarNoLocal,
  db,
  registrarAvaria,
  registrarSemCadastro,
  transferir,
} from '../data/db';
import { SALA_ALMOX, SALAS } from '../data/seed';
import { TIPOS, TIPOS_ORDEM } from '../data/tipos';
import type { Bem, Movimentacao, Tipo } from '../data/types';
import { linkConsulta, linkDespachar, linkHistorico } from '../router';
import { FotosDoBem, PalcoBem } from '../fotos/componentes';
import { ListaMovimentacoes } from '../components/ListaMovimentacoes';
import { SeloEstado } from '../components/SeloEstado';
import { IconeTipo } from '../components/IconeTipo';

function textoDaMov(m: Movimentacao): [string, string] {
  switch (m.acao) {
    case 'Conferência':
      return ['Bem conferido no local', m.origem];
    case 'Transferência':
      return ['Bem transferido', `${m.origem} → ${m.destino}`];
    case 'Avaria':
      return ['Avaria registrada', m.observacao || m.descricao];
    case 'Sem cadastro':
      return ['Bem registrado sem cadastro', m.origem];
    default:
      return [m.acao, m.destino];
  }
}

async function executar(acao: () => Promise<Movimentacao>): Promise<boolean> {
  try {
    const [titulo, descricao] = textoDaMov(await acao());
    toast.success(titulo, { description: descricao });
    return true;
  } catch (e) {
    toast.error('Não foi possível registrar', { description: (e as Error).message });
    return false;
  }
}

export function TelaBem({ lido }: { lido: string }) {
  // undefined = carregando; null = não encontrado
  const bem = useLiveQuery(async () => (await buscarBem(db, lido)) ?? null, [lido]);
  const [tipoNovo, setTipoNovo] = useState<Tipo>('outro');

  const tipo = bem ? bem.tipo : tipoNovo;
  const numero = bem ? bem.numero : lido;

  return (
    <>
      <div className="barra-voltar">
        <a className="btn fantasma" href="#/ler">
          <ArrowLeft size={18} /> Ler próxima etiqueta
        </a>
        <a className="btn fantasma" href={linkConsulta(bem ? bem.numero : '')}>
          <Search size={17} /> Inventário
        </a>
      </div>

      <div className="com-holo">
        <aside className="com-holo-palco">
          <PalcoBem bem={bem} tipo={tipo} numero={numero} legenda={bem ? bem.sala : 'não cadastrado'} />
        </aside>
        <div className="com-holo-conteudo">
          {bem === undefined ? (
            <p className="nota">Buscando…</p>
          ) : bem === null ? (
            <SemCadastro lido={lido} tipo={tipoNovo} aoMudarTipo={setTipoNovo} />
          ) : (
            <>
              <FichaBem bem={bem} lido={lido} />
              <FotosDoBem bem={bem} />
              <MovimentacoesDoBem bem={bem} />
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Destaque({ valor, children }: { valor: string; children: React.ReactNode }) {
  // Pisca suavemente quando o valor muda (transferência, avaria).
  const reduzir = useReducedMotion();
  const anterior = useRef(valor);
  const mudou = anterior.current !== valor;
  useEffect(() => {
    anterior.current = valor;
  }, [valor]);
  return (
    <motion.dd
      key={valor}
      initial={mudou && !reduzir ? { backgroundColor: 'var(--destaque-mudanca)' } : false}
      animate={{ backgroundColor: 'rgba(0,0,0,0)' }}
      transition={{ duration: 1.4 }}
    >
      {children}
    </motion.dd>
  );
}

function FichaBem({ bem, lido }: { bem: Bem; lido: string }) {
  const outrasSalas = SALAS.filter((s) => s !== bem.sala);
  const [destino, setDestino] = useState<string>(outrasSalas[0]);
  const [avariaAberta, setAvariaAberta] = useState(false);
  const [obs, setObs] = useState('');
  const destinoValido = (outrasSalas as readonly string[]).includes(destino) ? destino : outrasSalas[0];

  return (
    <section className="ficha" aria-labelledby="hBem">
      <div className="ficha-cabeca">
        <span className="ficha-tipo">
          <IconeTipo tipo={bem.tipo} size={16} /> {TIPOS[bem.tipo].nome}
        </span>
        <SeloEstado estado={bem.estado} semCadastro={bem.semCadastro} />
      </div>
      <h1 className="ficha-num" id="hBem">
        {bem.numero}
      </h1>
      <p className="ficha-desc">{bem.descricao}</p>
      {lido !== bem.numero && <p className="nota">Lido como “{lido}”, encontrado no cadastro como {bem.numero}.</p>}

      <dl className="ficha-dados">
        <dt>Local</dt>
        <Destaque valor={bem.sala}>{bem.sala}</Destaque>
        <dt>Responsável</dt>
        <dd>{bem.responsavel}</dd>
        <dt>Estado</dt>
        <Destaque valor={bem.estado}>{bem.estado}</Destaque>
      </dl>

      <div className="acoes">
        {bem.sala === SALA_ALMOX && (
          <a className="btn pri largo grande" href={linkDespachar(bem.numero)}>
            <Send size={19} /> Despachar para um servidor
          </a>
        )}
        <button className="btn confirma largo grande" onClick={() => executar(() => confirmarNoLocal(db, bem))}>
          <CircleCheck size={20} /> Confirmar no local
        </button>

        <div className="acao-grupo">
          <label htmlFor="sDestino">Transferir para</label>
          <div className="linha">
            <select id="sDestino" value={destinoValido} onChange={(e) => setDestino(e.target.value)}>
              {outrasSalas.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button className="btn" onClick={() => executar(() => transferir(db, bem, destinoValido))}>
              <ArrowRightLeft size={18} /> Transferir
            </button>
          </div>
        </div>

        {avariaAberta ? (
          <form
            className="acao-grupo"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await executar(() => registrarAvaria(db, bem, obs))) {
                setAvariaAberta(false);
                setObs('');
              }
            }}
          >
            <label htmlFor="tAvaria">O que aconteceu? (opcional)</label>
            <textarea id="tAvaria" rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: rodízio quebrado" autoFocus />
            <div className="linha">
              <button className="btn alerta" type="submit">
                <TriangleAlert size={18} /> Registrar avaria
              </button>
              <button className="btn fantasma" type="button" onClick={() => setAvariaAberta(false)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button className="btn largo" onClick={() => setAvariaAberta(true)}>
            <TriangleAlert size={18} /> Registrar avaria…
          </button>
        )}
      </div>
    </section>
  );
}

function SemCadastro({ lido, tipo, aoMudarTipo }: { lido: string; tipo: Tipo; aoMudarTipo: (t: Tipo) => void }) {
  const [sala, setSala] = useState<string>(SALAS[0]);
  const [desc, setDesc] = useState('');
  return (
    <section className="ficha" aria-labelledby="hBem">
      <div className="ficha-cabeca">
        <span className="ficha-tipo">
          <ScanBarcode size={16} /> Número lido
        </span>
        <span className="selo selo-avaria">não cadastrado</span>
      </div>
      <h1 className="ficha-num" id="hBem">
        {lido}
      </h1>
      <p className="ficha-desc">Este número não está no cadastro. Se o bem está aqui com esta etiqueta, registre onde foi encontrado.</p>
      <form
        className="acoes"
        onSubmit={(e) => {
          e.preventDefault();
          void executar(() => registrarSemCadastro(db, lido, sala, desc, tipo));
        }}
      >
        <div className="acao-grupo">
          <label htmlFor="sTipo">Tipo do bem</label>
          <select id="sTipo" value={tipo} onChange={(e) => aoMudarTipo(e.target.value as Tipo)}>
            {TIPOS_ORDEM.map((t) => (
              <option key={t} value={t}>
                {TIPOS[t].nome}
              </option>
            ))}
          </select>
        </div>
        <div className="acao-grupo">
          <label htmlFor="sSala">Encontrado em</label>
          <select id="sSala" value={sala} onChange={(e) => setSala(e.target.value)}>
            {SALAS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="acao-grupo">
          <label htmlFor="iDesc">Descrição do bem</label>
          <input id="iDesc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex.: cadeira sem etiqueta antiga" />
        </div>
        <button className="btn pri largo grande" type="submit">
          <PackagePlus size={20} /> Registrar bem sem cadastro
        </button>
      </form>
    </section>
  );
}

function MovimentacoesDoBem({ bem }: { bem: Bem }) {
  const movs = useLiveQuery(() => db.movimentacoes.where('chave').equals(bem.chave).reverse().sortBy('quando'), [bem.chave]);
  if (!movs?.length) return null;
  return (
    <section className="bloco" aria-labelledby="hMovBem">
      <div className="linha entre">
        <h2 id="hMovBem">Movimentações deste bem</h2>
        <a className="btn fantasma pequeno" href={linkHistorico(bem.numero)}>
          <History size={16} /> Histórico
        </a>
      </div>
      <ListaMovimentacoes movs={movs.slice(0, 5)} />
    </section>
  );
}
