import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, CircleCheck, Printer, ScanBarcode, Send, Undo2 } from 'lucide-react';
import { db } from '../../data/db';
import { ORGAO } from '../../data/seed';
import { cancelarDespacho, confirmarRecebimento, valorDespacho, valorItemDespacho } from '../../almox/servico';
import { reais } from '../../almox/dinheiro';
import { NOME_VIA } from '../../almox/conferencia';
import { linkAlmox, linkBem, linkDespachar, linkMaterial } from '../../router';
import { SeloDespacho, fmtDataHora, fmtQtd, unidadeDe } from './comum';

const fmtHora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function TelaGuia({ id }: { id: string }) {
  const d = useLiveQuery(async () => (await db.despachos.get(id)) ?? null, [id]);
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState('');

  if (d === undefined) return null;
  if (d === null) return <p className="vazio-curto">Guia {id} não encontrada.</p>;
  const temPermanente = d.itens.some((i) => i.kind === 'permanente');

  async function acao(fn: () => Promise<unknown>, ok: string, desc: string) {
    try {
      await fn();
      toast.success(ok, { description: desc });
      return true;
    } catch (e) {
      toast.error('Não foi possível concluir', { description: (e as Error).message });
      return false;
    }
  }

  return (
    <>
      <div className="barra-voltar nao-imprimir">
        <a className="btn fantasma" href={linkAlmox('despachos')}>
          <ArrowLeft size={18} /> Despachos
        </a>
        <a className="btn fantasma" href={linkDespachar()}>
          <Send size={17} /> Novo despacho
        </a>
      </div>

      <div className="doc-pagina">
        <article className="documento" aria-labelledby="hGuia">
          <header className="documento-cabeca">
            <div>
              <span className="documento-orgao">{ORGAO} · Almoxarifado</span>
              <h1 id="hGuia">Guia de remessa de material</h1>
            </div>
            <div className="documento-num">
              <span className="mono">{d.id}</span>
              <span>{fmtDataHora(d.quando)}</span>
            </div>
          </header>

          <div className={`documento-status status-${d.status}`}>
            <SeloDespacho status={d.status} />
            <span>
              {d.status === 'transito' && 'Saiu do almoxarifado com baixa no estoque. Falta o servidor confirmar o recebimento.'}
              {d.status === 'recebido' && `Recebido pelo servidor em ${fmtDataHora(d.recebidoEm!)}.`}
              {d.status === 'cancelado' &&
                `Cancelada em ${fmtDataHora(d.canceladoEm!)}; itens devolvidos ao estoque${d.motivoCancelamento ? ` · ${d.motivoCancelamento}` : ''}.`}
            </span>
          </div>

          <dl className="documento-partes">
            <div>
              <dt>Origem</dt>
              <dd>
                Almoxarifado
                <span>{d.despachadoPor}</span>
              </dd>
            </div>
            <div>
              <dt>Destinatário</dt>
              <dd>
                {d.servidor.nome} <span className="mono">mat. {d.servidor.matricula}</span>
                <span>
                  {d.servidor.setor} · {d.servidor.sala}
                </span>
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
              {d.itens.map((it) =>
                it.kind === 'consumo' ? (
                  <tr key={it.codigo}>
                    <td className="mono">
                      <a href={linkMaterial(it.codigo)}>{it.codigo}</a>
                    </td>
                    <td>{it.nome}</td>
                    <td className="num">
                      {fmtQtd(it.quantidade)} {unidadeDe(it.quantidade, it.unidade)}
                    </td>
                    <td className="num">{reais(it.custoMedio)}</td>
                    <td className="num">{reais(valorItemDespacho(it))}</td>
                  </tr>
                ) : (
                  <tr key={it.numero}>
                    <td className="mono">
                      <a href={linkBem(it.numero)}>{it.numero}</a>
                    </td>
                    <td>
                      {it.descricao} <span className="selo selo-neutro">permanente</span>
                      {it.conferido ? (
                        <span className={`conferido-guia${it.conferido.via === 'digitado' ? ' digitado' : ''}`}>
                          <ScanBarcode size={13} aria-hidden="true" /> Conferido por {NOME_VIA[it.conferido.via]} às {fmtHora(it.conferido.quando)}
                        </span>
                      ) : (
                        <span className="conferido-guia sem">Sem conferência registrada</span>
                      )}
                    </td>
                    <td className="num">1 unidade</td>
                    <td className="num">—</td>
                    <td className="num">—</td>
                  </tr>
                ),
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4}>Total do material de consumo</td>
                <td className="num">{reais(valorDespacho(d))}</td>
              </tr>
            </tfoot>
          </table>

          {d.observacao && <p className="documento-obs">Observação: {d.observacao}</p>}

          {temPermanente && (
            <section className="termo">
              <h2>Termo de responsabilidade</h2>
              <p>
                Declaro ter recebido os bens permanentes relacionados acima, em perfeito estado, e assumo a responsabilidade pela sua guarda e
                conservação, comprometendo-me a comunicar ao setor de patrimônio qualquer transferência, extravio ou dano.
              </p>
            </section>
          )}

          <div className="assinaturas">
            <div>
              <span className="assinatura-linha" />
              Expedido por · {d.despachadoPor}
            </div>
            <div>
              <span className="assinatura-linha" />
              Recebido por · {d.servidor.nome}
            </div>
          </div>
        </article>

        <aside className="doc-acoes nao-imprimir" aria-label="Ações da guia">
          {d.status === 'transito' && (
            <button
              className="btn confirma largo grande"
              onClick={() => acao(() => confirmarRecebimento(db, d.id), 'Recebimento confirmado', `${d.id} · ${d.servidor.nome}`)}
            >
              <CircleCheck size={19} /> Confirmar recebimento
            </button>
          )}
          <button className="btn largo" onClick={() => window.print()}>
            <Printer size={18} /> Imprimir guia
          </button>
          {d.status === 'transito' &&
            (cancelando ? (
              <form
                className="acao-grupo"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await acao(() => cancelarDespacho(db, d.id, motivo), 'Despacho cancelado', 'Itens devolvidos ao estoque (estorno)')) setCancelando(false);
                }}
              >
                <label htmlFor="tMotivoCanc">Motivo do cancelamento</label>
                <textarea id="tMotivoCanc" rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: setor pediu o item errado" autoFocus />
                <div className="linha">
                  <button className="btn alerta" type="submit">
                    <Undo2 size={17} /> Cancelar e estornar
                  </button>
                  <button className="btn fantasma" type="button" onClick={() => setCancelando(false)}>
                    Voltar
                  </button>
                </div>
              </form>
            ) : (
              <button className="btn fantasma largo" onClick={() => setCancelando(true)}>
                <Undo2 size={17} /> Cancelar despacho…
              </button>
            ))}
        </aside>
      </div>
    </>
  );
}
