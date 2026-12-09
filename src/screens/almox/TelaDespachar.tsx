import { useLiveQuery } from 'dexie-react-hooks';
import { useDeferredValue, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Check, CircleCheck, CircleDashed, Minus, Plus, ScanBarcode, Search, Send, UserPlus, X } from 'lucide-react';
import { db } from '../../data/db';
import { SALA_ALMOX } from '../../data/seed';
import { semAcento } from '../../data/inventario';
import type { Bem, Servidor } from '../../data/types';
import { despachar, salvarServidor } from '../../almox/servico';
import { faltamConferir, type Conferencia } from '../../almox/conferencia';
import { SETORES } from '../../almox/seedAlmox';
import { reais } from '../../almox/dinheiro';
import { IconeTipo } from '../../components/IconeTipo';
import { irPara, linkAlmox, linkGuia } from '../../router';
import { Passo, iniciais, qtdUnidade } from './comum';
import { ConferenciaBens } from './ConferenciaBens';

export function TelaDespachar({ itemInicial }: { itemInicial: string }) {
  const servidores = useLiveQuery(() => db.servidores.toArray(), []);
  const materiais = useLiveQuery(() => db.materiais.orderBy('codigo').toArray(), []);
  const bensAlmox = useLiveQuery(() => db.bens.where('sala').equals(SALA_ALMOX).sortBy('numero'), []);
  const cadastro = useLiveQuery(() => db.bens.toArray(), []);

  const [matricula, setMatricula] = useState('');
  const [buscaServ, setBuscaServ] = useState('');
  const [novoAberto, setNovoAberto] = useState(false);
  const [qtd, setQtd] = useState<Record<string, number>>(() => (itemInicial.startsWith('MAT-') ? { [itemInicial]: 1 } : {}));
  const [bens, setBens] = useState<Set<string>>(() => new Set(itemInicial && !itemInicial.startsWith('MAT-') ? [itemInicial] : []));
  const [conferencias, setConferencias] = useState<Record<string, Conferencia>>({});
  const [obs, setObs] = useState('');
  const [enviando, setEnviando] = useState(false);

  const buscaAdiada = useDeferredValue(buscaServ);
  const listaServ = useMemo(() => {
    const palavras = semAcento(buscaAdiada).split(/\s+/).filter(Boolean);
    return [...(servidores ?? [])]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .filter((s) => palavras.every((p) => semAcento(`${s.nome} ${s.matricula} ${s.setor} ${s.sala}`).includes(p)));
  }, [servidores, buscaAdiada]);
  const servidor = servidores?.find((s) => s.matricula === matricula);

  const disponiveis = materiais?.filter((m) => m.saldo > 0 || qtd[m.codigo]) ?? [];
  const bensValidos = bensAlmox?.filter((b) => bens.has(b.numero)) ?? [];
  const linhasConsumo = (materiais ?? []).filter((m) => (qtd[m.codigo] ?? 0) > 0);
  const total = linhasConsumo.reduce((t, m) => t + qtd[m.codigo] * m.custoMedio, 0);
  const nItens = linhasConsumo.length + bensValidos.length;
  const excedido = linhasConsumo.find((m) => qtd[m.codigo] > m.saldo);
  const pendentes = faltamConferir(
    bensValidos.map((b) => b.numero),
    conferencias,
  );

  function mudarQtd(codigo: string, valor: number, max: number) {
    const v = Math.max(0, Math.min(max, Math.floor(valor) || 0));
    setQtd((q) => ({ ...q, [codigo]: v }));
  }
  function alternarBem(numero: string) {
    setBens((b) => {
      const n = new Set(b);
      if (n.has(numero)) n.delete(numero);
      else n.add(numero);
      return n;
    });
    // Tirar um bem do despacho descarta a conferência dele.
    setConferencias(({ [numero]: _, ...resto }) => resto);
  }
  function conferir(numero: string, c: Conferencia) {
    setConferencias((atual) => ({ ...atual, [numero]: c }));
  }
  function incluirEConferir(bem: Bem, c: Conferencia) {
    setBens((b) => new Set(b).add(bem.numero));
    conferir(bem.numero, c);
    toast.success(`${bem.numero} incluído no despacho`, { description: bem.descricao });
  }

  async function enviar() {
    if (!servidor || !nItens || excedido || pendentes.length) return;
    setEnviando(true);
    try {
      const d = await despachar(db, {
        servidor,
        consumo: linhasConsumo.map((m) => ({ codigo: m.codigo, quantidade: qtd[m.codigo] })),
        bens: bensValidos.map((b) => b.numero),
        conferencias,
        observacao: obs,
      });
      toast.success(`Despacho ${d.id} registrado`, {
        description: `Baixa automática de ${d.itens.length} ${d.itens.length === 1 ? 'item' : 'itens'} · para ${servidor.nome}`,
      });
      irPara(linkGuia(d.id));
    } catch (e) {
      toast.error('Despacho não realizado', { description: (e as Error).message });
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="barra-voltar">
        <a className="btn fantasma" href={linkAlmox()}>
          <ArrowLeft size={18} /> Almoxarifado
        </a>
      </div>
      <header className="titulo-tela">
        <h1>Despachar para servidor</h1>
        <p className="nota">
          O material sai do almoxarifado com baixa automática no estoque, e o despacho gera uma guia de remessa numerada.
        </p>
      </header>

      <div className="form-com-resumo">
        <div className="passos">
          <Passo
            n={1}
            titulo="Para quem?"
            extra={
              <button className="btn fantasma pequeno" type="button" onClick={() => setNovoAberto((v) => !v)} aria-expanded={novoAberto}>
                <UserPlus size={16} /> Novo servidor
              </button>
            }
          >
            {novoAberto && (
              <NovoServidor
                aoSalvar={(s) => {
                  setMatricula(s.matricula);
                  setNovoAberto(false);
                  setBuscaServ('');
                }}
                aoCancelar={() => setNovoAberto(false)}
              />
            )}
            <div className="busca busca-compacta">
              <Search size={18} className="busca-icone" aria-hidden="true" />
              <input
                type="search"
                value={buscaServ}
                onChange={(e) => setBuscaServ(e.target.value)}
                placeholder="Nome, matrícula ou setor"
                aria-label="Buscar servidor"
                id="iServidor"
              />
            </div>
            <div className="pessoas" role="radiogroup" aria-label="Servidor que vai receber">
              {listaServ.map((s) => (
                <button
                  key={s.matricula}
                  type="button"
                  role="radio"
                  aria-checked={s.matricula === matricula}
                  className="pessoa"
                  onClick={() => setMatricula(s.matricula)}
                >
                  <span className="pessoa-avatar" aria-hidden="true">
                    {iniciais(s.nome)}
                  </span>
                  <span className="pessoa-corpo">
                    <span className="pessoa-nome">{s.nome}</span>
                    <span className="pessoa-meta">
                      {s.setor} · {s.sala}
                    </span>
                  </span>
                  <span className="pessoa-mat mono">mat. {s.matricula}</span>
                  {s.matricula === matricula && <Check size={18} className="pessoa-ok" aria-hidden="true" />}
                </button>
              ))}
              {servidores && !listaServ.length && <p className="vazio-curto">Ninguém encontrado. Use “Novo servidor”.</p>}
            </div>
          </Passo>

          <Passo n={2} titulo="O que vai?">
            <h3 className="sub-titulo">Material de consumo</h3>
            <ul className="itens-escolha">
              {disponiveis.map((m) => {
                const q = qtd[m.codigo] ?? 0;
                return (
                  <li key={m.codigo} className={q ? 'escolhido' : undefined}>
                    <span className="mat-icone" aria-hidden="true">
                      <IconeTipo tipo={m.tipo} size={20} />
                    </span>
                    <span className="item-corpo">
                      <span className="item-nome">{m.nome}</span>
                      <span className="item-meta">
                        Saldo {qtdUnidade(m.saldo, m.unidade)} · {reais(m.custoMedio)}/{m.unidade}
                      </span>
                    </span>
                    <span className="stepper">
                      <button type="button" onClick={() => mudarQtd(m.codigo, q - 1, m.saldo)} disabled={!q} aria-label={`Menos ${m.nome}`}>
                        <Minus size={16} />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={m.saldo}
                        value={q || ''}
                        placeholder="0"
                        onChange={(e) => mudarQtd(m.codigo, Number(e.target.value), m.saldo)}
                        aria-label={`Quantidade de ${m.nome}`}
                      />
                      <button type="button" onClick={() => mudarQtd(m.codigo, q + 1, m.saldo)} disabled={q >= m.saldo} aria-label={`Mais ${m.nome}`}>
                        <Plus size={16} />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>

            <h3 className="sub-titulo">Bens permanentes no almoxarifado</h3>
            {bensAlmox?.length ? (
              <ul className="itens-escolha">
                {bensAlmox.map((b) => (
                  <li key={b.numero} className={bens.has(b.numero) ? 'escolhido' : undefined}>
                    <label className="item-check">
                      <input type="checkbox" checked={bens.has(b.numero)} onChange={() => alternarBem(b.numero)} />
                      <span className="mat-icone" aria-hidden="true">
                        <IconeTipo tipo={b.tipo} size={20} />
                      </span>
                      <span className="item-corpo">
                        <span className="item-nome">{b.descricao}</span>
                        <span className="item-meta mono">Tombamento {b.numero}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vazio-curto">Nenhum bem permanente guardado.</p>
            )}
          </Passo>

          {bensValidos.length > 0 && (
            <Passo n={3} titulo="Conferência dos bens">
              <p className="nota passo-nota">
                Antes de despachar, leia a etiqueta de tombamento de cada bem para confirmar que é ele mesmo que está saindo.
              </p>
              <ConferenciaBens
                bens={bensValidos}
                conferencias={conferencias}
                cadastro={cadastro ?? []}
                aoConferir={conferir}
                aoIncluir={incluirEConferir}
              />
            </Passo>
          )}

          <Passo n={bensValidos.length ? 4 : 3} titulo="Observação (opcional)">
            <textarea id="tObsDesp" rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: reposição mensal do setor" />
          </Passo>
        </div>

        <aside className="resumo" aria-label="Resumo do despacho">
          <h2>Resumo</h2>
          <div className="resumo-dest">
            {servidor ? (
              <>
                <span className="pessoa-avatar" aria-hidden="true">
                  {iniciais(servidor.nome)}
                </span>
                <span>
                  <strong>{servidor.nome}</strong>
                  <span className="pessoa-meta">
                    {servidor.setor} · {servidor.sala}
                  </span>
                </span>
              </>
            ) : (
              <span className="nota">Escolha quem vai receber.</span>
            )}
          </div>
          <ul className="resumo-itens">
            {linhasConsumo.map((m) => (
              <li key={m.codigo}>
                <span>{m.nome}</span>
                <span className="mono">{qtdUnidade(qtd[m.codigo], m.unidade)}</span>
              </li>
            ))}
            {bensValidos.map((b) => (
              <li key={b.numero} className={conferencias[b.numero] ? 'resumo-conferido' : 'resumo-pendente'}>
                <span>
                  {conferencias[b.numero] ? (
                    <CircleCheck size={15} aria-label="conferido" />
                  ) : (
                    <CircleDashed size={15} aria-label="não conferido" />
                  )}{' '}
                  {b.descricao}
                </span>
                <span className="mono">{b.numero}</span>
              </li>
            ))}
            {!nItens && <li className="nota">Nenhum item escolhido.</li>}
          </ul>
          <div className="resumo-total">
            <span>Valor (custo médio)</span>
            <strong>{reais(total)}</strong>
          </div>
          {excedido && <p className="aviso">Quantidade de {excedido.nome} maior que o saldo.</p>}
          {pendentes.length > 0 && (
            <p className="aviso aviso-conf" role="status">
              <ScanBarcode size={17} /> Falta conferir {pendentes.length} {pendentes.length === 1 ? 'bem' : 'bens'}: leia a etiqueta de tombamento.
            </p>
          )}
          <button
            className="btn confirma largo grande"
            onClick={enviar}
            disabled={!servidor || !nItens || !!excedido || pendentes.length > 0 || enviando}
          >
            <Send size={19} /> Despachar e dar baixa
          </button>
          <p className="nota resumo-nota">
            {bensValidos.length
              ? 'Os bens permanentes passam para a sala e a responsabilidade do servidor (termo na guia).'
              : 'A guia pode ser impressa para assinatura de quem recebe.'}
          </p>
        </aside>
      </div>
    </>
  );
}

function NovoServidor({ aoSalvar, aoCancelar }: { aoSalvar: (s: Servidor) => void; aoCancelar: () => void }) {
  const [nome, setNome] = useState('');
  const [mat, setMat] = useState('');
  const [setor, setSetor] = useState(SETORES[0].setor);
  return (
    <form
      className="mini-form"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          const sala = SETORES.find((s) => s.setor === setor)!.sala;
          const s = await salvarServidor(db, { matricula: mat, nome, setor, sala });
          toast.success('Servidor cadastrado', { description: `${s.nome} · ${s.setor}` });
          aoSalvar(s);
        } catch (err) {
          toast.error('Não foi possível cadastrar', { description: (err as Error).message });
        }
      }}
    >
      <div className="campos">
        <label className="campo">
          Nome
          <input id="iNovoNome" value={nome} onChange={(e) => setNome(e.target.value)} required autoFocus />
        </label>
        <label className="campo">
          Matrícula
          <input id="iNovoMat" value={mat} onChange={(e) => setMat(e.target.value)} inputMode="numeric" required />
        </label>
        <label className="campo">
          Setor
          <select id="sNovoSetor" value={setor} onChange={(e) => setSetor(e.target.value)}>
            {SETORES.map((s) => (
              <option key={s.setor} value={s.setor}>
                {s.setor} — {s.sala}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="linha">
        <button className="btn pri" type="submit">
          <UserPlus size={17} /> Cadastrar e escolher
        </button>
        <button className="btn fantasma" type="button" onClick={aoCancelar}>
          <X size={17} /> Cancelar
        </button>
      </div>
    </form>
  );
}
