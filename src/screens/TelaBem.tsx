import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type FormEvent } from 'react';
import {
  buscarBem,
  confirmarNoLocal,
  db,
  registrarAvaria,
  registrarSemCadastro,
  transferir,
} from '../data/db';
import { SALAS } from '../data/seed';
import type { Bem, Movimentacao } from '../data/types';
import { linkHistorico } from '../router';
import { ListaMovimentacoes } from '../components/ListaMovimentacoes';

function textoDaMov(m: Movimentacao): string {
  switch (m.acao) {
    case 'Conferência':
      return `Conferido em ${m.origem}`;
    case 'Transferência':
      return `Transferido de ${m.origem} para ${m.destino}`;
    case 'Avaria':
      return 'Avaria registrada' + (m.observacao ? `: ${m.observacao}` : '');
    case 'Sem cadastro':
      return `Registrado sem cadastro em ${m.origem}`;
  }
}

export function TelaBem({ lido }: { lido: string }) {
  // undefined = carregando; null = não encontrado
  const bem = useLiveQuery(async () => (await buscarBem(db, lido)) ?? null, [lido]);
  const [feito, setFeito] = useState('');
  const [falha, setFalha] = useState('');

  async function executar(acao: () => Promise<Movimentacao>) {
    setFalha('');
    try {
      setFeito(textoDaMov(await acao()));
    } catch (e) {
      setFeito('');
      setFalha((e as Error).message);
    }
  }

  return (
    <>
      <div className="linha voltar">
        <a className="btn" href="#/">
          ← Ler próxima etiqueta
        </a>
      </div>

      {bem === undefined ? (
        <p className="nota">Buscando…</p>
      ) : bem === null ? (
        <SemCadastro lido={lido} aoRegistrar={(sala, desc) => executar(() => registrarSemCadastro(db, lido, sala, desc))} />
      ) : (
        <FichaBem bem={bem} lido={lido} executar={executar} />
      )}

      {feito && (
        <p className="ok" role="status">
          ✓ {feito}
        </p>
      )}
      {falha && (
        <p className="aviso" role="alert">
          {falha}
        </p>
      )}

      {bem && <MovimentacoesDoBem bem={bem} />}
    </>
  );
}

function FichaBem({ bem, lido, executar }: { bem: Bem; lido: string; executar: (a: () => Promise<Movimentacao>) => void }) {
  const outrasSalas = SALAS.filter((s) => s !== bem.sala);
  const [destino, setDestino] = useState<string>(outrasSalas[0]);
  const [avariaAberta, setAvariaAberta] = useState(false);
  const [obs, setObs] = useState('');
  const destinoValido = outrasSalas.includes(destino as (typeof outrasSalas)[number]) ? destino : outrasSalas[0];

  return (
    <section className="ficha" aria-labelledby="hBem">
      <div className="ficha-topo">
        <div className="placa-num mono" id="hBem">
          {bem.numero}
        </div>
        {bem.semCadastro && <span className="selo selo-no">sem cadastro</span>}
        {bem.estado === 'Com avaria' && <span className="selo selo-no">com avaria</span>}
      </div>
      {lido !== bem.numero && <p className="nota">Lido como “{lido}”, encontrado no cadastro como {bem.numero}.</p>}
      <dl>
        <dt>Descrição</dt>
        <dd>{bem.descricao}</dd>
        <dt>Local</dt>
        <dd>{bem.sala}</dd>
        <dt>Responsável</dt>
        <dd>{bem.responsavel}</dd>
        <dt>Estado</dt>
        <dd>{bem.estado}</dd>
      </dl>

      <div className="acoes">
        <button className="btn pri largo" onClick={() => executar(() => confirmarNoLocal(db, bem))}>
          Confirmar no local
        </button>

        <div className="grupo">
          <label htmlFor="sDestino">Transferir para</label>
          <div className="linha">
            <select id="sDestino" value={destinoValido} onChange={(e) => setDestino(e.target.value)}>
              {outrasSalas.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button className="btn" onClick={() => executar(() => transferir(db, bem, destinoValido))}>
              Transferir
            </button>
          </div>
        </div>

        {avariaAberta ? (
          <form
            className="grupo"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              executar(() => registrarAvaria(db, bem, obs));
              setAvariaAberta(false);
              setObs('');
            }}
          >
            <label htmlFor="tAvaria">O que aconteceu? (opcional)</label>
            <textarea id="tAvaria" rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: rodízio quebrado" />
            <div className="linha">
              <button className="btn aviso-btn" type="submit">
                Registrar avaria
              </button>
              <button className="btn" type="button" onClick={() => setAvariaAberta(false)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button className="btn largo" onClick={() => setAvariaAberta(true)}>
            Registrar avaria…
          </button>
        )}
      </div>
    </section>
  );
}

function SemCadastro({ lido, aoRegistrar }: { lido: string; aoRegistrar: (sala: string, descricao: string) => void }) {
  const [sala, setSala] = useState<string>(SALAS[0]);
  const [desc, setDesc] = useState('');
  return (
    <section className="ficha" aria-labelledby="hBem">
      <div className="ficha-topo">
        <div className="placa-num mono" id="hBem">
          {lido}
        </div>
        <span className="selo selo-no">não cadastrado</span>
      </div>
      <p>Este número não está no cadastro. Se o bem está aqui com esta etiqueta, registre onde foi encontrado.</p>
      <form
        className="acoes"
        onSubmit={(e) => {
          e.preventDefault();
          aoRegistrar(sala, desc);
        }}
      >
        <div className="grupo">
          <label htmlFor="sSala">Encontrado em</label>
          <select id="sSala" value={sala} onChange={(e) => setSala(e.target.value)}>
            {SALAS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="grupo">
          <label htmlFor="iDesc">Descrição do bem</label>
          <input id="iDesc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex.: ventilador de coluna" />
        </div>
        <button className="btn pri largo" type="submit">
          Registrar bem sem cadastro
        </button>
      </form>
    </section>
  );
}

function MovimentacoesDoBem({ bem }: { bem: Bem }) {
  const movs = useLiveQuery(
    () => db.movimentacoes.where('chave').equals(bem.chave).reverse().sortBy('quando'),
    [bem.chave],
  );
  if (!movs?.length) return null;
  return (
    <section aria-labelledby="hMovBem">
      <div className="linha entre">
        <h2 id="hMovBem">Movimentações deste bem</h2>
        <a className="btn link" href={linkHistorico(bem.numero)}>
          Ver no histórico
        </a>
      </div>
      <ListaMovimentacoes movs={movs.slice(0, 5)} />
    </section>
  );
}
