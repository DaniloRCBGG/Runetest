import { useLiveQuery } from 'dexie-react-hooks';
import { useDeferredValue, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  CircleAlert,
  ClipboardCheck,
  Coins,
  Mail,
  CalendarDays,
  PackageOpen,
  Phone,
  Search,
  Send,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { db } from '../../data/db';
import { SALA_ALMOX } from '../../data/seed';
import { semAcento } from '../../data/inventario';
import { situacao } from '../../almox/estoque';
import { formatarCnpj } from '../../almox/cnpj';
import { reais } from '../../almox/dinheiro';
import { valorDespacho, valorEntrada, valorEstoque } from '../../almox/servico';
import { IconeTipo } from '../../components/IconeTipo';
import { MiniFoto } from '../../fotos/componentes';
import { SeloEstado } from '../../components/SeloEstado';
import { linkAlmox, linkBem, linkDespachar, linkEntrada, linkGuia, linkMaterial, linkReceber, type AbaAlmox } from '../../router';
import { BarraSaldo, SeloDespacho, SeloEntrada, SeloSituacao, fmtData, fmtDataHora, fmtQtd, unidadeDe } from './comum';

const ABAS: { id: AbaAlmox; nome: string }[] = [
  { id: 'estoque', nome: 'Estoque' },
  { id: 'despachos', nome: 'Despachos' },
  { id: 'recebimentos', nome: 'Recebimentos' },
  { id: 'fornecedores', nome: 'Fornecedores' },
];

export function TelaAlmox({ aba }: { aba: AbaAlmox }) {
  const materiais = useLiveQuery(() => db.materiais.orderBy('codigo').toArray(), []);
  const despachos = useLiveQuery(() => db.despachos.orderBy('quando').reverse().toArray(), []);
  const entradas = useLiveQuery(() => db.entradas.orderBy('criadaEm').reverse().toArray(), []);

  const abaixo = materiais?.filter((m) => situacao(m.saldo, m.estoqueMinimo) !== 'ok').length ?? 0;
  const transito = despachos?.filter((d) => d.status === 'transito').length ?? 0;
  const aguardando = entradas?.filter((e) => e.status === 'aguardando').length ?? 0;

  return (
    <div>
      <header className="titulo-tela almox-topo">
        <div>
          <h1>Almoxarifado</h1>
          <p className="nota">Estoque, despachos para servidores e recebimento de novas levas de fornecedores.</p>
        </div>
        <div className="almox-acoes">
          <a className="btn pri grande" href={linkDespachar()}>
            <Send size={19} /> Despachar para servidor
          </a>
          <a className="btn grande" href={linkReceber()}>
            <PackageOpen size={19} /> Receber nova leva
          </a>
        </div>
      </header>

      <div className="numeros numeros-almox">
        <div className="numero-card">
          <span className="numero-valor">
            <Coins size={20} /> {materiais ? reais(valorEstoque(materiais)) : '…'}
          </span>
          <span className="numero-rotulo">valor em estoque (custo médio)</span>
        </div>
        <a className={`numero-card${abaixo ? ' numero-alerta' : ''}`} href={linkAlmox('estoque')}>
          <span className="numero-valor">
            <CircleAlert size={20} /> {abaixo}
          </span>
          <span className="numero-rotulo">itens abaixo do mínimo</span>
        </a>
        <a className="numero-card" href={linkAlmox('despachos')}>
          <span className="numero-valor">
            <Truck size={20} /> {transito}
          </span>
          <span className="numero-rotulo">despachos em trânsito</span>
        </a>
        <a className={`numero-card${aguardando ? ' numero-alerta' : ''}`} href={linkAlmox('recebimentos')}>
          <span className="numero-valor">
            <ClipboardCheck size={20} /> {aguardando}
          </span>
          <span className="numero-rotulo">levas aguardando conferência</span>
        </a>
      </div>

      <nav className="segmento" aria-label="Seções do almoxarifado">
        {ABAS.map((a) => (
          <a key={a.id} href={linkAlmox(a.id)} aria-current={a.id === aba ? 'page' : undefined}>
            {a.nome}
            {a.id === 'despachos' && transito > 0 && <span className="segmento-n">{transito}</span>}
            {a.id === 'recebimentos' && aguardando > 0 && <span className="segmento-n">{aguardando}</span>}
          </a>
        ))}
      </nav>

      {aba === 'estoque' && <Estoque />}
      {aba === 'despachos' && <Despachos />}
      {aba === 'recebimentos' && <Recebimentos />}
      {aba === 'fornecedores' && <Fornecedores />}
    </div>
  );
}

type FiltroEstoque = 'todos' | 'baixo';

function Estoque() {
  const materiais = useLiveQuery(() => db.materiais.orderBy('codigo').toArray(), []);
  const bens = useLiveQuery(() => db.bens.where('sala').equals(SALA_ALMOX).sortBy('numero'), []);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<FiltroEstoque>('todos');
  const adiada = useDeferredValue(busca);
  const reduzir = useReducedMotion();

  const lista = useMemo(() => {
    const palavras = semAcento(adiada).split(/\s+/).filter(Boolean);
    return (materiais ?? []).filter((m) => {
      if (filtro === 'baixo' && situacao(m.saldo, m.estoqueMinimo) === 'ok') return false;
      const texto = semAcento(`${m.codigo} ${m.nome} ${m.unidade} ${m.localizacao}`);
      return palavras.every((p) => texto.includes(p));
    });
  }, [materiais, adiada, filtro]);
  const nBaixo = materiais?.filter((m) => situacao(m.saldo, m.estoqueMinimo) !== 'ok').length ?? 0;

  return (
    <>
      <div className="busca">
        <Search size={19} className="busca-icone" aria-hidden="true" />
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Material, código ou localização"
          aria-label="Buscar material"
        />
        {busca && (
          <button className="busca-limpar" onClick={() => setBusca('')} aria-label="Limpar busca">
            <X size={16} />
          </button>
        )}
      </div>
      <div className="chips">
        <button className="chip" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>
          Todos <span className="chip-n">{materiais?.length ?? 0}</span>
        </button>
        <button className="chip" aria-pressed={filtro === 'baixo'} onClick={() => setFiltro('baixo')}>
          Repor <span className="chip-n">{nBaixo}</span>
        </button>
      </div>

      <h2 className="secao-titulo">Material de consumo</h2>
      <ul className="mat-lista">
        {lista.map((m, i) => (
          <motion.li
            key={m.codigo}
            initial={reduzir ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.025, 0.25) }}
          >
            <a className="mat-cartao" href={linkMaterial(m.codigo)}>
              <span className="mat-icone" aria-hidden="true">
                <IconeTipo tipo={m.tipo} size={22} />
              </span>
              <span className="mat-corpo">
                <span className="mat-nome">{m.nome}</span>
                <span className="mat-meta">
                  <span className="mono">{m.codigo}</span> · {m.localizacao}
                </span>
                <BarraSaldo material={m} />
              </span>
              <span className="mat-saldo">
                <strong>{fmtQtd(m.saldo)}</strong>
                <span>{unidadeDe(m.saldo, m.unidade)}</span>
                <SeloSituacao material={m} />
              </span>
            </a>
          </motion.li>
        ))}
      </ul>
      {materiais && !lista.length && <p className="vazio-curto">Nenhum material encontrado.</p>}

      <h2 className="secao-titulo">Bens permanentes guardados</h2>
      <p className="nota">Bens tombados que estão no almoxarifado esperando destino.</p>
      {bens?.length ? (
        <ul className="bens-almox">
          {bens.map((b) => (
            <li key={b.numero}>
              <a className="bem-linha" href={linkBem(b.numero)}>
                <MiniFoto bem={b} classe="mini-pequena" />
                <span className="bem-linha-corpo">
                  <span className="mono">{b.numero}</span>
                  <span>{b.descricao}</span>
                </span>
                <SeloEstado estado={b.estado} semCadastro={b.semCadastro} />
              </a>
              <a className="btn pequeno" href={linkDespachar(b.numero)} aria-label={`Despachar ${b.numero}`}>
                <Send size={15} /> Despachar
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="vazio-curto">Nenhum bem permanente no almoxarifado.</p>
      )}
    </>
  );
}

function Despachos() {
  const despachos = useLiveQuery(() => db.despachos.orderBy('quando').reverse().toArray(), []);
  if (!despachos) return null;
  if (!despachos.length) return <p className="vazio-curto">Nenhum despacho ainda.</p>;
  return (
    <ul className="docs">
      {despachos.map((d) => (
        <li key={d.id}>
          <a className="doc-linha" href={linkGuia(d.id)}>
            <span className="doc-id mono">{d.id}</span>
            <span className="doc-corpo">
              <span className="doc-titulo">
                <UserRound size={15} aria-hidden="true" /> {d.servidor.nome}
              </span>
              <span className="doc-meta">
                {d.servidor.setor} · {fmtDataHora(d.quando)} · {d.itens.length} {d.itens.length === 1 ? 'item' : 'itens'}
              </span>
            </span>
            <span className="doc-fim">
              <SeloDespacho status={d.status} />
              <span className="doc-valor">{reais(valorDespacho(d))}</span>
            </span>
            <ArrowRight size={18} className="doc-seta" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Recebimentos() {
  const entradas = useLiveQuery(() => db.entradas.orderBy('criadaEm').reverse().toArray(), []);
  if (!entradas) return null;
  if (!entradas.length) return <p className="vazio-curto">Nenhum recebimento ainda.</p>;
  return (
    <ul className="docs">
      {entradas.map((e) => (
        <li key={e.id}>
          <a className="doc-linha" href={linkEntrada(e.id)}>
            <span className="doc-id mono">{e.id}</span>
            <span className="doc-corpo">
              <span className="doc-titulo">
                <Building2 size={15} aria-hidden="true" /> {e.fornecedorNome}
              </span>
              <span className="doc-meta">
                NF {e.notaFiscal} · {fmtDataHora(e.criadaEm)} · {e.itens.length} {e.itens.length === 1 ? 'item' : 'itens'}
              </span>
            </span>
            <span className="doc-fim">
              <SeloEntrada status={e.status} />
              <span className="doc-valor">{reais(valorEntrada(e))}</span>
            </span>
            <ArrowRight size={18} className="doc-seta" aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Fornecedores() {
  const fornecedores = useLiveQuery(() => db.fornecedores.toArray(), []);
  const entradas = useLiveQuery(() => db.entradas.toArray(), []);
  if (!fornecedores) return null;
  const lista = [...fornecedores].sort((a, b) => a.razaoSocial.localeCompare(b.razaoSocial, 'pt-BR'));
  return (
    <>
      <p className="nota">
        Fornecedores entram aqui na primeira leva recebida. Para um fornecedor novo, use <a href={linkReceber()}>Receber nova leva</a> e informe o CNPJ.
      </p>
      <ul className="fornecedores">
        {lista.map((f) => {
          const dele = entradas?.filter((e) => e.fornecedorCnpj === f.cnpj) ?? [];
          const total = dele.filter((e) => e.status === 'definitivo').reduce((t, e) => t + valorEntrada(e), 0);
          return (
            <li key={f.cnpj} className="fornecedor">
              <div className="fornecedor-cabeca">
                <span className="fornecedor-icone" aria-hidden="true">
                  <Building2 size={20} />
                </span>
                <div>
                  <h3>{f.razaoSocial}</h3>
                  <span className="mono fornecedor-cnpj">CNPJ {formatarCnpj(f.cnpj)}</span>
                </div>
              </div>
              <dl className="fornecedor-dados">
                {f.contato && (
                  <div>
                    <dt>
                      <UserRound size={14} /> Contato
                    </dt>
                    <dd>{f.contato}</dd>
                  </div>
                )}
                {f.telefone && (
                  <div>
                    <dt>
                      <Phone size={14} /> Telefone
                    </dt>
                    <dd>{f.telefone}</dd>
                  </div>
                )}
                {f.email && (
                  <div>
                    <dt>
                      <Mail size={14} /> E-mail
                    </dt>
                    <dd>{f.email}</dd>
                  </div>
                )}
                <div>
                  <dt>
                    <CalendarDays size={14} /> Desde
                  </dt>
                  <dd>{fmtData(f.desde)}</dd>
                </div>
              </dl>
              <div className="fornecedor-rodape">
                <span>
                  {dele.length} {dele.length === 1 ? 'leva' : 'levas'} · {reais(total)} recebidos
                </span>
                <a className="btn pequeno" href={linkReceber(f.cnpj)}>
                  <PackageOpen size={15} /> Nova leva
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
