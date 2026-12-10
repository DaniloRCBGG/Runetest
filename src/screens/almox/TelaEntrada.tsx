import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Camera, CircleCheck, CircleX, PackageOpen, Printer, Tags } from 'lucide-react';
import { db } from '../../data/db';
import { ORGAO } from '../../data/seed';
import { atestarEntrada, recusarEntrada, valorEntrada, valorItemEntrada } from '../../almox/servico';
import { formatarCnpj } from '../../almox/cnpj';
import { reais } from '../../almox/dinheiro';
import { linkAlmox, linkBem, linkEtiquetas, linkMaterial, linkReceber } from '../../router';
import { SeloEntrada, fmtDataHora, fmtQtd, unidadeDe } from './comum';

export function TelaEntrada({ id }: { id: string }) {
  const e = useLiveQuery(async () => (await db.entradas.get(id)) ?? null, [id]);
  const [por, setPor] = useState('Comissão de recebimento');
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState('');

  if (e === undefined) return null;
  if (e === null) return <p className="vazio-curto">Entrada {id} não encontrada.</p>;
  const tombamentos = e.itens.flatMap((it) => (it.kind === 'permanente' ? (it.tombamentos ?? []) : []));

  async function atestar() {
    try {
      const ok = await atestarEntrada(db, id, por.trim() || 'Comissão de recebimento');
      const novos = ok.itens.flatMap((it) => (it.kind === 'permanente' ? (it.tombamentos ?? []) : []));
      toast.success('Recebimento definitivo atestado', {
        description: novos.length ? `Estoque atualizado · ${novos.length} bens tombados (${novos[0]}…)` : 'Estoque atualizado com o custo médio recalculado',
      });
    } catch (err) {
      toast.error('Não foi possível atestar', { description: (err as Error).message });
    }
  }

  return (
    <>
      <div className="barra-voltar nao-imprimir">
        <a className="btn fantasma" href={linkAlmox('recebimentos')}>
          <ArrowLeft size={18} /> Recebimentos
        </a>
        <a className="btn fantasma" href={linkReceber()}>
          <PackageOpen size={17} /> Nova leva
        </a>
      </div>

      <div className="doc-pagina">
        <article className="documento" aria-labelledby="hEntrada">
          <header className="documento-cabeca">
            <div>
              <span className="documento-orgao">{ORGAO} · Almoxarifado</span>
              <h1 id="hEntrada">{e.status === 'definitivo' ? 'Termo de recebimento definitivo' : 'Recebimento de material'}</h1>
            </div>
            <div className="documento-num">
              <span className="mono">{e.id}</span>
              <span>{fmtDataHora(e.criadaEm)}</span>
            </div>
          </header>

          <div className={`documento-status status-${e.status}`}>
            <SeloEntrada status={e.status} />
            <span>
              {e.status === 'aguardando' &&
                'Recebimento provisório: a mercadoria chegou, mas ainda não foi conferida. O estoque só muda com o recebimento definitivo.'}
              {e.status === 'definitivo' && `Atestado por ${e.atestadoPor} em ${fmtDataHora(e.atestadoEm!)}. Material incorporado ao estoque.`}
              {e.status === 'recusado' && `Recusado em ${fmtDataHora(e.recusadoEm!)} · ${e.motivoRecusa}`}
            </span>
          </div>

          <dl className="documento-partes">
            <div>
              <dt>Fornecedor</dt>
              <dd>
                {e.fornecedorNome}
                <span className="mono">CNPJ {formatarCnpj(e.fornecedorCnpj)}</span>
              </dd>
            </div>
            <div>
              <dt>Documento</dt>
              <dd>
                NF {e.notaFiscal}
                <span>{e.empenho ? `Empenho ${e.empenho}` : 'Sem empenho informado'}</span>
              </dd>
            </div>
          </dl>

          <table className="tabela">
            <thead>
              <tr>
                <th>Código</th>
                <th>Descrição</th>
                <th className="num">Qtd.</th>
                <th className="num">Valor unit.</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {e.itens.map((it, i) => (
                <tr key={i}>
                  <td className="mono">
                    {it.kind === 'consumo' ? <a href={linkMaterial(it.codigo)}>{it.codigo}</a> : <span className="selo selo-neutro">permanente</span>}
                  </td>
                  <td>
                    {it.kind === 'consumo' ? it.nome : it.descricao}
                    {it.kind === 'permanente' && it.tombamentos?.length ? (
                      <span className="tombamentos">
                        {it.tombamentos.map((t) => (
                          <a key={t} className="mono" href={linkBem(t)}>
                            {t}
                          </a>
                        ))}
                      </span>
                    ) : null}
                  </td>
                  <td className="num">
                    {fmtQtd(it.quantidade)} {it.kind === 'consumo' ? unidadeDe(it.quantidade, it.unidade) : unidadeDe(it.quantidade, 'unidade')}
                  </td>
                  <td className="num">{reais(it.valorUnitario)}</td>
                  <td className="num">{reais(valorItemEntrada(it))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>Valor total</td>
                <td className="num">{reais(valorEntrada(e))}</td>
              </tr>
            </tfoot>
          </table>

          {e.observacao && <p className="documento-obs">Observação: {e.observacao}</p>}

          <div className="assinaturas">
            <div>
              <span className="assinatura-linha" />
              Recebido provisoriamente por · {e.recebidoPor}
            </div>
            <div>
              <span className="assinatura-linha" />
              {e.status === 'definitivo' ? `Atestado por · ${e.atestadoPor}` : 'Atestado do recebimento definitivo'}
            </div>
          </div>
        </article>

        <aside className="doc-acoes nao-imprimir" aria-label="Ações do recebimento">
          {e.status === 'aguardando' && (
            <>
              <label className="campo">
                Atestado por
                <input id="iAtestadoPor" value={por} onChange={(ev) => setPor(ev.target.value)} />
              </label>
              <button className="btn confirma largo grande" onClick={atestar}>
                <CircleCheck size={19} /> Atestar recebimento definitivo
              </button>
              {recusando ? (
                <form
                  className="acao-grupo"
                  onSubmit={async (ev) => {
                    ev.preventDefault();
                    try {
                      await recusarEntrada(db, e.id, motivo);
                      toast.success('Entrega recusada', { description: 'Nada entrou no estoque.' });
                      setRecusando(false);
                    } catch (err) {
                      toast.error('Não foi possível recusar', { description: (err as Error).message });
                    }
                  }}
                >
                  <label htmlFor="tMotivoRec">Motivo da recusa</label>
                  <textarea id="tMotivoRec" rows={2} value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Ex.: produto diferente do empenhado" autoFocus />
                  <div className="linha">
                    <button className="btn alerta" type="submit">
                      <CircleX size={17} /> Recusar entrega
                    </button>
                    <button className="btn fantasma" type="button" onClick={() => setRecusando(false)}>
                      Voltar
                    </button>
                  </div>
                </form>
              ) : (
                <button className="btn fantasma largo" onClick={() => setRecusando(true)}>
                  <CircleX size={17} /> Recusar entrega…
                </button>
              )}
            </>
          )}
          {tombamentos.length > 0 && (
            <div className="tombados">
              <h2>
                <Tags size={18} /> Bens tombados
              </h2>
              <p className="nota">Imprima as etiquetas e cole nos bens antes de despachar. Fotografe cada bem para registrar como chegou.</p>
              <ul>
                {tombamentos.map((t) => (
                  <li key={t}>
                    <a className="mono" href={linkBem(t)}>
                      {t}
                    </a>
                    <a className="btn pequeno" href={linkEtiquetas(t)}>
                      <Tags size={15} /> Etiqueta
                    </a>
                    <a className="btn pequeno" href={linkBem(t)} aria-label={`Fotografar o bem ${t}`}>
                      <Camera size={15} /> Foto
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button className="btn largo" onClick={() => window.print()}>
            <Printer size={18} /> Imprimir
          </button>
        </aside>
      </div>
    </>
  );
}
