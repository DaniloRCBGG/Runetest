import { ArrowRightLeft, Camera, CircleCheck, PackageCheck, PackagePlus, Send, TriangleAlert, Undo2, type LucideIcon } from 'lucide-react';
import type { Movimentacao } from '../data/types';
import { linkBem } from '../router';

const fmtData = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const fmtHora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const ACAO: Record<Movimentacao['acao'], { classe: string; Icone: LucideIcon }> = {
  Conferência: { classe: 'acao-ok', Icone: CircleCheck },
  Transferência: { classe: 'acao-tr', Icone: ArrowRightLeft },
  Avaria: { classe: 'acao-av', Icone: TriangleAlert },
  'Sem cadastro': { classe: 'acao-nc', Icone: PackagePlus },
  Incorporação: { classe: 'acao-ok', Icone: PackageCheck },
  Despacho: { classe: 'acao-tr', Icone: Send },
  Devolução: { classe: 'acao-nc', Icone: Undo2 },
  Foto: { classe: 'acao-foto', Icone: Camera },
};

export function ListaMovimentacoes({ movs }: { movs: readonly Movimentacao[] }) {
  return (
    <ul className="movs">
      {movs.map((m) => {
        const { classe, Icone } = ACAO[m.acao];
        return (
          <li key={m.id} className={classe}>
            <span className="mov-icone" aria-hidden="true">
              <Icone size={18} />
            </span>
            <div className="mov-corpo">
              <div className="mov-linha1">
                <a className="mov-num" href={linkBem(m.numero)}>
                  {m.numero}
                </a>
                <span className="acao">{m.acao}</span>
                <time dateTime={new Date(m.quando).toISOString()}>
                  {fmtData(m.quando)} · {fmtHora(m.quando)}
                </time>
              </div>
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
        );
      })}
    </ul>
  );
}
