import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, PackageOpen, Send } from 'lucide-react';
import { db } from '../../data/db';
import { TIPOS } from '../../data/tipos';
import type { MovEstoque } from '../../data/types';
import { reais } from '../../almox/dinheiro';
import { Holograma } from '../../holograma/Holograma';
import { IconeTipo } from '../../components/IconeTipo';
import { linkAlmox, linkDespachar, linkEntrada, linkGuia, linkReceber } from '../../router';
import { BarraSaldo, SeloSituacao, fmtDataHora, fmtQtd, qtdUnidade } from './comum';

const SINAL: Record<MovEstoque['tipo'], string> = { Implantação: '', Entrada: '+', Estorno: '+', Saída: '−' };

function LinkDocumento({ doc }: { doc: string }) {
  const id = doc.split(' ')[0];
  if (id.startsWith('GR-')) return <a href={linkGuia(id)}>{doc}</a>;
  if (id.startsWith('ENT-')) return <a href={linkEntrada(id)}>{doc}</a>;
  return <>{doc}</>;
}

export function TelaMaterial({ codigo }: { codigo: string }) {
  const mat = useLiveQuery(async () => (await db.materiais.get(codigo)) ?? null, [codigo]);
  const linhas = useLiveQuery(() => db.movEstoque.where('codigo').equals(codigo).reverse().sortBy('quando'), [codigo]);

  return (
    <>
      <div className="barra-voltar">
        <a className="btn fantasma" href={linkAlmox()}>
          <ArrowLeft size={18} /> Almoxarifado
        </a>
      </div>
      {mat === null ? (
        <p className="vazio-curto">Material {codigo} não encontrado.</p>
      ) : (
        <div className="com-holo">
          <aside className="com-holo-palco">{mat && <Holograma tipo={mat.tipo} numero={mat.codigo} legenda={mat.localizacao} />}</aside>
          <div className="com-holo-conteudo">
            {mat && (
              <section className="ficha" aria-labelledby="hMat">
                <div className="ficha-cabeca">
                  <span className="ficha-tipo">
                    <IconeTipo tipo={mat.tipo} size={16} /> Material de consumo · {TIPOS[mat.tipo].nome}
                  </span>
                  <SeloSituacao material={mat} />
                </div>
                <h1 className="ficha-titulo" id="hMat">
                  {mat.nome}
                </h1>
                <p className="mono ficha-codigo">{mat.codigo}</p>

                <div className="saldo-grande">
                  <strong>{fmtQtd(mat.saldo)}</strong>
                  <span>{qtdUnidade(mat.saldo, mat.unidade).replace(/^\S+ /, '')} em estoque</span>
                </div>
                <BarraSaldo material={mat} />
                <p className="nota saldo-min">Estoque mínimo: {qtdUnidade(mat.estoqueMinimo, mat.unidade)}</p>

                <dl className="ficha-dados">
                  <dt>Custo médio</dt>
                  <dd>{reais(mat.custoMedio)} por {mat.unidade}</dd>
                  <dt>Valor em estoque</dt>
                  <dd>{reais(mat.saldo * mat.custoMedio)}</dd>
                  <dt>Localização</dt>
                  <dd>{mat.localizacao}</dd>
                </dl>

                <div className="acoes">
                  <a className={`btn pri largo grande${mat.saldo ? '' : ' desativado'}`} href={mat.saldo ? linkDespachar(mat.codigo) : undefined} aria-disabled={!mat.saldo}>
                    <Send size={19} /> Despachar este material
                  </a>
                  <a className="btn largo" href={linkReceber()}>
                    <PackageOpen size={18} /> Registrar nova leva
                  </a>
                </div>
              </section>
            )}

            <section className="secao" aria-labelledby="hKardex">
              <h2 id="hKardex" className="secao-titulo">
                Ficha de estoque
              </h2>
              <p className="nota">Cada entrada e saída, com o saldo e o custo médio depois do movimento.</p>
              <ol className="kardex">
                {linhas?.map((l) => (
                  <li key={l.id} className={`kardex-${l.tipo === 'Saída' ? 'saida' : 'entrada'}`}>
                    <span className="kardex-qtd">
                      {SINAL[l.tipo]}
                      {fmtQtd(l.quantidade)}
                    </span>
                    <span className="kardex-corpo">
                      <span className="kardex-linha1">
                        <strong>{l.tipo}</strong> · <LinkDocumento doc={l.documento} />
                      </span>
                      <span className="kardex-meta">
                        {fmtDataHora(l.quando)} · {l.contraparte} · {reais(l.valorUnitario)}/un.
                      </span>
                    </span>
                    <span className="kardex-saldo">
                      saldo <strong>{fmtQtd(l.saldoApos)}</strong>
                      <span>médio {reais(l.custoMedioApos)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
