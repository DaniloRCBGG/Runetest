import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { db, redefinirDemonstracao } from '../data/db';
import { movimentacoesParaCsv } from '../data/csv';
import { filtrarPorNumero } from '../data/filtro';
import { ListaMovimentacoes } from '../components/ListaMovimentacoes';

function nomeArquivo() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `movimentacoes-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.csv`;
}

export function TelaHistorico({ filtroInicial }: { filtroInicial: string }) {
  const [filtro, setFiltro] = useState(filtroInicial);
  const todas = useLiveQuery(() => db.movimentacoes.orderBy('quando').reverse().toArray(), []);
  const movs = useMemo(() => filtrarPorNumero(todas ?? [], filtro), [todas, filtro]);
  const [aviso, setAviso] = useState('');

  async function exportar() {
    const arquivo = new File([movimentacoesParaCsv(movs)], nomeArquivo(), { type: 'text/csv;charset=utf-8' });
    // No celular, abre a folha de compartilhamento (e-mail, WhatsApp, Drive…).
    if (navigator.canShare?.({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo], title: 'Movimentações patrimoniais' });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(arquivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = arquivo.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function redefinir() {
    if (!confirm('Apagar o histórico e voltar o cadastro fictício ao estado inicial?')) return;
    await redefinirDemonstracao(db);
    setAviso('Demonstração redefinida.');
  }

  return (
    <section aria-labelledby="hHist" className="sem-margem">
      <h2 id="hHist">Histórico de movimentações</h2>
      <div className="linha">
        <label htmlFor="iFiltro" className="oculto-visual">
          Filtrar por número
        </label>
        <input
          id="iFiltro"
          type="search"
          className="mono filtro"
          inputMode="numeric"
          placeholder="Filtrar por número"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        />
        <button className="btn pri" onClick={exportar} disabled={!movs.length}>
          Exportar CSV
        </button>
      </div>
      <p className="nota contagem" aria-live="polite">
        {todas === undefined
          ? 'Carregando…'
          : filtro.trim()
            ? `${movs.length} de ${todas.length} movimentações`
            : `${todas.length} movimentações`}
      </p>
      {todas && !movs.length ? (
        <p className="vazio">{filtro.trim() ? 'Nenhuma movimentação para este número.' : 'Nenhuma movimentação ainda. Leia uma etiqueta para começar.'}</p>
      ) : (
        <ListaMovimentacoes movs={movs} />
      )}

      <div className="redefinir">
        <button className="btn link" onClick={redefinir}>
          Redefinir demonstração
        </button>
        {aviso && <span className="nota"> {aviso}</span>}
      </div>
    </section>
  );
}
