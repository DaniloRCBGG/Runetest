import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, BadgeCheck, Building2, ClipboardList, Plus, Sparkles, Trash2, TriangleAlert } from 'lucide-react';
import { db } from '../../data/db';
import { TIPOS } from '../../data/tipos';
import type { Material, Tipo } from '../../data/types';
import { registrarEntrada, type LinhaEntrada } from '../../almox/servico';
import { formatarCnpj, soDigitos, validarCnpj } from '../../almox/cnpj';
import { lerReais, paraCampo, reais } from '../../almox/dinheiro';
import { irPara, linkAlmox, linkEntrada } from '../../router';
import { Passo, fmtData } from './comum';

const UNIDADES = ['unidade', 'resma', 'caixa', 'pacote', 'cartucho', 'rolo', 'frasco'];
const TIPOS_CONSUMO: Tipo[] = ['resma', 'toner', 'caixa', 'outro'];
const TIPOS_PERMANENTE: Tipo[] = ['cadeira-giratoria', 'cadeira-fixa', 'mesa-reta', 'mesa-l', 'mesa-circular', 'outro'];

type Modo = 'consumo' | 'novo' | 'permanente';
interface Linha {
  chave: number;
  modo: Modo;
  codigo: string;
  nome: string;
  unidade: string;
  tipo: Tipo;
  minimo: string;
  descricao: string;
  quantidade: string;
  valor: string;
}

let proximaChave = 1;
const novaLinha = (materiais?: Material[]): Linha => ({
  chave: proximaChave++,
  modo: 'consumo',
  codigo: materiais?.[0]?.codigo ?? '',
  nome: '',
  unidade: 'unidade',
  tipo: 'caixa',
  minimo: '10',
  descricao: '',
  quantidade: '1',
  valor: materiais?.[0] ? paraCampo(materiais[0].custoMedio) : '',
});

function paraPedido(l: Linha): LinhaEntrada {
  const quantidade = Number(l.quantidade);
  const valorUnitario = lerReais(l.valor);
  if (l.modo === 'consumo') return { kind: 'consumo', codigo: l.codigo, quantidade, valorUnitario };
  if (l.modo === 'novo')
    return { kind: 'novo', nome: l.nome, unidade: l.unidade, tipo: l.tipo, estoqueMinimo: Number(l.minimo), quantidade, valorUnitario };
  return { kind: 'permanente', descricao: l.descricao, tipo: l.tipo, quantidade, valorUnitario };
}

export function TelaReceber({ cnpjInicial }: { cnpjInicial: string }) {
  const materiais = useLiveQuery(() => db.materiais.orderBy('codigo').toArray(), []);
  const fornecedores = useLiveQuery(() => db.fornecedores.toArray(), []);

  const [cnpj, setCnpj] = useState(formatarCnpj(cnpjInicial));
  const [razao, setRazao] = useState('');
  const [contato, setContato] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [nf, setNf] = useState('');
  const [empenho, setEmpenho] = useState('');
  const [obs, setObs] = useState('');
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [enviando, setEnviando] = useState(false);

  // Primeira linha quando o catálogo carregar
  if (materiais && !linhas.length && !enviando) setLinhas([novaLinha(materiais)]);

  const digitos = soDigitos(cnpj);
  const completo = digitos.length === 14;
  const valido = completo && validarCnpj(digitos);
  const conhecido = valido ? fornecedores?.find((f) => f.cnpj === digitos) : undefined;
  const novo = valido && fornecedores && !conhecido;

  const mudar = (chave: number, campos: Partial<Linha>) => setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...campos } : l)));
  const total = linhas.reduce((t, l) => {
    const v = lerReais(l.valor);
    const q = Number(l.quantidade);
    return t + (Number.isFinite(v) && Number.isInteger(q) && q > 0 ? v * q : 0);
  }, 0);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!valido) return toast.error('CNPJ inválido', { description: 'Confira os 14 dígitos.' });
    const ruim = linhas.find((l) => !Number.isFinite(lerReais(l.valor)));
    if (ruim) return toast.error('Valor unitário inválido', { description: 'Use o formato 1.234,56.' });
    setEnviando(true);
    try {
      const ent = await registrarEntrada(db, {
        fornecedor: conhecido ?? { cnpj: digitos, razaoSocial: razao, contato, telefone, email },
        notaFiscal: nf,
        empenho,
        observacao: obs,
        itens: linhas.map(paraPedido),
      });
      toast.success(`Recebimento provisório ${ent.id}`, {
        description: novo ? `Fornecedor novo cadastrado: ${ent.fornecedorNome}` : 'Aguardando conferência para entrar no estoque',
      });
      irPara(linkEntrada(ent.id));
    } catch (err) {
      toast.error('Não foi possível registrar', { description: (err as Error).message });
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="barra-voltar">
        <a className="btn fantasma" href={linkAlmox('recebimentos')}>
          <ArrowLeft size={18} /> Recebimentos
        </a>
      </div>
      <header className="titulo-tela">
        <h1>Receber nova leva</h1>
        <p className="nota">
          Registre a entrega com a nota fiscal. Ela fica como <strong>recebimento provisório</strong> até alguém conferir e atestar o
          recebimento definitivo — só então o material entra no estoque e os bens recebem tombamento.
        </p>
      </header>

      <form className="form-com-resumo" onSubmit={enviar}>
        <div className="passos">
          <Passo n={1} titulo="Fornecedor">
            <div className="chips chips-fornecedores" aria-label="Fornecedores conhecidos">
              {fornecedores?.map((f) => (
                <button key={f.cnpj} type="button" className="chip" aria-pressed={f.cnpj === digitos} onClick={() => setCnpj(formatarCnpj(f.cnpj))}>
                  <Building2 size={15} /> {f.razaoSocial.replace(/ (Ltda|Indústria|Suprimentos).*$/, '')}
                </button>
              ))}
            </div>
            <label className="campo">
              CNPJ
              <input
                id="iCnpj"
                className="mono"
                value={cnpj}
                onChange={(e) => setCnpj(formatarCnpj(e.target.value))}
                inputMode="numeric"
                placeholder="00.000.000/0000-00"
                aria-invalid={completo && !valido}
                required
              />
            </label>
            {completo && !valido && (
              <p className="aviso" role="alert">
                <TriangleAlert size={18} /> CNPJ inválido: os dígitos verificadores não conferem.
              </p>
            )}
            {conhecido && (
              <div className="fornecedor-achado">
                <BadgeCheck size={20} />
                <span>
                  <strong>{conhecido.razaoSocial}</strong>
                  <span className="nota">
                    Fornecedor cadastrado desde {fmtData(conhecido.desde)}
                    {conhecido.contato ? ` · contato: ${conhecido.contato}` : ''}
                  </span>
                </span>
              </div>
            )}
            {novo && (
              <div className="fornecedor-novo">
                <p className="fornecedor-novo-titulo">
                  <Sparkles size={18} /> Fornecedor novo — será cadastrado junto com esta entrada
                </p>
                <div className="campos">
                  <label className="campo campo-largo">
                    Razão social
                    <input id="iRazao" value={razao} onChange={(e) => setRazao(e.target.value)} required />
                  </label>
                  <label className="campo">
                    Contato
                    <input value={contato} onChange={(e) => setContato(e.target.value)} />
                  </label>
                  <label className="campo">
                    Telefone
                    <input value={telefone} onChange={(e) => setTelefone(e.target.value)} inputMode="tel" />
                  </label>
                  <label className="campo">
                    E-mail
                    <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
                  </label>
                </div>
              </div>
            )}
          </Passo>

          <Passo n={2} titulo="Documento">
            <div className="campos">
              <label className="campo">
                Nota fiscal
                <input id="iNf" value={nf} onChange={(e) => setNf(e.target.value)} placeholder="000.000.000" required />
              </label>
              <label className="campo">
                Nota de empenho
                <input id="iEmpenho" value={empenho} onChange={(e) => setEmpenho(e.target.value)} placeholder={`${new Date().getFullYear()}NE000000`} />
              </label>
              <label className="campo campo-largo">
                Observação
                <input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: entrega parcial, caixas lacradas" />
              </label>
            </div>
          </Passo>

          <Passo n={3} titulo="Itens da leva">
            <ol className="linhas-entrada">
              {linhas.map((l, i) => (
                <li key={l.chave} className="linha-entrada">
                  <div className="linha-entrada-topo">
                    <span className="linha-entrada-n">Item {i + 1}</span>
                    <div className="segmento segmento-mini" role="radiogroup" aria-label={`Categoria do item ${i + 1}`}>
                      {(
                        [
                          ['consumo', 'Do catálogo'],
                          ['novo', 'Material novo'],
                          ['permanente', 'Bem permanente'],
                        ] as const
                      ).map(([m, nome]) => (
                        <button
                          key={m}
                          type="button"
                          role="radio"
                          aria-checked={l.modo === m}
                          onClick={() => mudar(l.chave, { modo: m, tipo: m === 'permanente' ? 'cadeira-giratoria' : 'caixa' })}
                        >
                          {nome}
                        </button>
                      ))}
                    </div>
                    {linhas.length > 1 && (
                      <button type="button" className="btn fantasma pequeno" onClick={() => setLinhas((ls) => ls.filter((x) => x.chave !== l.chave))} aria-label={`Remover item ${i + 1}`}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div className="campos">
                    {l.modo === 'consumo' && (
                      <label className="campo campo-largo">
                        Material
                        <select
                          value={l.codigo}
                          onChange={(e) => {
                            const m = materiais?.find((x) => x.codigo === e.target.value);
                            mudar(l.chave, { codigo: e.target.value, valor: m ? paraCampo(m.custoMedio) : l.valor });
                          }}
                        >
                          {materiais?.map((m) => (
                            <option key={m.codigo} value={m.codigo}>
                              {m.codigo} · {m.nome} ({m.unidade})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {l.modo === 'novo' && (
                      <>
                        <label className="campo campo-largo">
                          Nome do material
                          <input value={l.nome} onChange={(e) => mudar(l.chave, { nome: e.target.value })} placeholder="Ex.: Grampeador 26/6" required />
                        </label>
                        <label className="campo">
                          Unidade
                          <select value={l.unidade} onChange={(e) => mudar(l.chave, { unidade: e.target.value })}>
                            {UNIDADES.map((u) => (
                              <option key={u}>{u}</option>
                            ))}
                          </select>
                        </label>
                        <label className="campo">
                          Tipo (holograma)
                          <select value={l.tipo} onChange={(e) => mudar(l.chave, { tipo: e.target.value as Tipo })}>
                            {TIPOS_CONSUMO.map((t) => (
                              <option key={t} value={t}>
                                {TIPOS[t].nome}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="campo">
                          Estoque mínimo
                          <input type="number" min={0} value={l.minimo} onChange={(e) => mudar(l.chave, { minimo: e.target.value })} />
                        </label>
                      </>
                    )}
                    {l.modo === 'permanente' && (
                      <>
                        <label className="campo campo-largo">
                          Descrição do bem
                          <input value={l.descricao} onChange={(e) => mudar(l.chave, { descricao: e.target.value })} placeholder="Ex.: Cadeira giratória com braços" required />
                        </label>
                        <label className="campo">
                          Tipo
                          <select value={l.tipo} onChange={(e) => mudar(l.chave, { tipo: e.target.value as Tipo })}>
                            {TIPOS_PERMANENTE.map((t) => (
                              <option key={t} value={t}>
                                {TIPOS[t].nome}
                              </option>
                            ))}
                          </select>
                        </label>
                      </>
                    )}
                    <label className="campo">
                      Quantidade
                      <input type="number" min={1} step={1} inputMode="numeric" value={l.quantidade} onChange={(e) => mudar(l.chave, { quantidade: e.target.value })} required />
                    </label>
                    <label className="campo">
                      Valor unitário (R$)
                      <input inputMode="decimal" value={l.valor} onChange={(e) => mudar(l.chave, { valor: e.target.value })} placeholder="0,00" required />
                    </label>
                  </div>
                  {l.modo === 'permanente' && Number(l.quantidade) > 0 && (
                    <p className="nota">Gera {l.quantidade} {Number(l.quantidade) === 1 ? 'número' : 'números'} de tombamento no recebimento definitivo.</p>
                  )}
                </li>
              ))}
            </ol>
            <button type="button" className="btn largo" onClick={() => setLinhas((ls) => [...ls, novaLinha(materiais)])}>
              <Plus size={18} /> Adicionar item
            </button>
          </Passo>
        </div>

        <aside className="resumo" aria-label="Resumo do recebimento">
          <h2>Resumo</h2>
          <div className="resumo-dest">
            <Building2 size={20} />
            <span>
              <strong>{conhecido?.razaoSocial ?? (novo ? razao || 'Fornecedor novo' : 'Informe o CNPJ')}</strong>
              <span className="pessoa-meta">{valido ? formatarCnpj(digitos) : '—'}</span>
            </span>
          </div>
          <ul className="resumo-itens">
            <li>
              <span>Itens</span>
              <span className="mono">{linhas.length}</span>
            </li>
            <li>
              <span>Nota fiscal</span>
              <span className="mono">{nf || '—'}</span>
            </li>
          </ul>
          <div className="resumo-total">
            <span>Valor da nota</span>
            <strong>{reais(total)}</strong>
          </div>
          <button className="btn pri largo grande" type="submit" disabled={!valido || enviando}>
            <ClipboardList size={19} /> Registrar recebimento provisório
          </button>
          <p className="nota resumo-nota">O estoque não muda agora: a conferência vem depois, na tela da entrada.</p>
        </aside>
      </form>
    </>
  );
}
