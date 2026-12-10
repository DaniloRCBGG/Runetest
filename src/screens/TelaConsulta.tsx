import { useLiveQuery } from 'dexie-react-hooks';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, MapPin, Search, SearchX, UserRound, X } from 'lucide-react';
import { db } from '../data/db';
import { contarPorGrupo, filtrarInventario } from '../data/inventario';
import { GRUPOS, TIPOS, type Grupo } from '../data/tipos';
import { ORGAO } from '../data/seed';
import type { Bem } from '../data/types';
import { MiniFoto, PalcoBem } from '../fotos/componentes';
import { IconeTipo } from '../components/IconeTipo';
import { CodigoBarras } from '../components/CodigoBarras';
import { SeloEstado } from '../components/SeloEstado';
import { irPara, linkBem, linkConsulta } from '../router';

export function TelaConsulta({ selecionado }: { selecionado: string }) {
  const bens = useLiveQuery(() => db.bens.orderBy('numero').toArray(), []);
  const [busca, setBusca] = useState('');
  const [grupo, setGrupo] = useState<Grupo | null>(null);
  const buscaAdiada = useDeferredValue(busca);
  const reduzir = useReducedMotion();
  const palco = useRef<HTMLElement>(null);

  const filtrados = useMemo(() => filtrarInventario(bens ?? [], { busca: buscaAdiada, grupo }), [bens, buscaAdiada, grupo]);
  const contagem = useMemo(() => contarPorGrupo(bens ?? []), [bens]);
  const atual: Bem | undefined = bens?.find((b) => b.numero === selecionado) ?? filtrados[0] ?? bens?.[0];

  function escolher(b: Bem) {
    irPara(linkConsulta(b.numero));
    // No celular o holograma fica acima da lista: sobe até ele.
    if (matchMedia('(max-width: 899px)').matches) palco.current?.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <div className="com-holo">
      <aside ref={palco} className="com-holo-palco" aria-label="Bem selecionado">
        {atual ? (
          <>
            <PalcoBem key={atual.numero} bem={atual} tipo={atual.tipo} numero={atual.numero} legenda={atual.sala} />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={atual.numero}
                className="selecao"
                initial={reduzir ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduzir ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <div className="selecao-topo">
                  <h2 className="selecao-desc">{atual.descricao}</h2>
                  <SeloEstado estado={atual.estado} semCadastro={atual.semCadastro} />
                </div>
                <p className="selecao-info">
                  <span>
                    <MapPin size={15} /> {atual.sala}
                  </span>
                  <span>
                    <UserRound size={15} /> {atual.responsavel}
                  </span>
                </p>
                <a className="btn pri largo" href={linkBem(atual.numero)}>
                  Abrir ficha do bem <ArrowRight size={18} />
                </a>
              </motion.div>
            </AnimatePresence>
          </>
        ) : (
          <div className="holo holo-vazio" />
        )}
      </aside>

      <section className="com-holo-conteudo" aria-labelledby="hInv">
        <header className="titulo-tela">
          <h1 id="hInv">Inventário</h1>
          <p className="nota">
            {bens ? `${bens.length} bens de teste` : 'Carregando…'} · toque em um bem para ver a foto ou o holograma
          </p>
        </header>

        <div className="busca">
          <Search size={18} className="busca-icone" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar por número, descrição, tipo ou sala"
            placeholder="Número, descrição, tipo ou sala"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            enterKeyHint="search"
          />
          {busca && (
            <button className="busca-limpar" onClick={() => setBusca('')} aria-label="Limpar busca">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="chips" role="group" aria-label="Filtrar por tipo">
          <button className="chip" aria-pressed={grupo === null} onClick={() => setGrupo(null)}>
            Todos <span className="chip-n">{bens?.length ?? 0}</span>
          </button>
          {GRUPOS.filter((g) => g.id !== 'outros' || contagem.outros > 0).map((g) => (
            <button key={g.id} className="chip" aria-pressed={grupo === g.id} onClick={() => setGrupo(grupo === g.id ? null : g.id)}>
              {g.nome} <span className="chip-n">{contagem[g.id]}</span>
            </button>
          ))}
        </div>

        <p className="nota contagem" aria-live="polite">
          {bens && (busca || grupo) ? `${filtrados.length} ${filtrados.length === 1 ? 'bem encontrado' : 'bens encontrados'}` : ''}
        </p>

        {bens && !filtrados.length ? (
          <div className="vazio">
            <SearchX size={28} />
            <p>Nenhum bem encontrado. Tente outro número ou palavra.</p>
          </div>
        ) : (
          <motion.ul className="cartoes" layout={!reduzir}>
            <AnimatePresence initial={false}>
              {filtrados.map((b, i) => (
                <motion.li
                  key={b.numero}
                  layout={!reduzir}
                  initial={reduzir ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduzir ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.22, delay: reduzir ? 0 : Math.min(i, 8) * 0.025 }}
                >
                  <button
                    className="cartao"
                    aria-pressed={atual?.numero === b.numero}
                    onClick={() => escolher(b)}
                    onDoubleClick={() => irPara(linkBem(b.numero))}
                  >
                    <span className="cartao-orgao">{ORGAO.toUpperCase()} · PATRIMÔNIO</span>
                    {b.fotoCapa !== undefined && <MiniFoto bem={b} classe="cartao-foto" />}
                    <span className="cartao-tipo">
                      <IconeTipo tipo={b.tipo} size={18} /> {TIPOS[b.tipo].nome}
                    </span>
                    <span className="cartao-desc">{b.descricao}</span>
                    <CodigoBarras valor={b.numero} />
                    <span className="cartao-num">{b.numero}</span>
                    <span className="cartao-sala">
                      <MapPin size={13} /> {b.sala}
                    </span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </section>
    </div>
  );
}
