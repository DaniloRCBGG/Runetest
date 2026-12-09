import type { Movimentacao } from '../data/types';
import { linkBem } from '../router';

const fmt = (ms: number) =>
  new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

const CLASSE: Record<Movimentacao['acao'], string> = {
  Conferência: 'acao-ok',
  Transferência: 'acao-tr',
  Avaria: 'acao-av',
  'Sem cadastro': 'acao-nc',
};

export function ListaMovimentacoes({ movs }: { movs: readonly Movimentacao[] }) {
  return (
    <ul className="movs">
      {movs.map((m) => (
        <li key={m.id}>
          <time dateTime={new Date(m.quando).toISOString()}>{fmt(m.quando)}</time>
          <div>
            <a className="mono mov-num" href={linkBem(m.numero)}>
              {m.numero}
            </a>{' '}
            <span className={`acao ${CLASSE[m.acao]}`}>{m.acao}</span>
            <div className="mov-desc">{m.descricao}</div>
            <div className="mov-local">
              {m.acao === 'Transferência' ? (
                <>
                  {m.origem} → <b>{m.destino}</b>
                </>
              ) : (
                m.origem
              )}
              {m.observacao && <> · “{m.observacao}”</>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
