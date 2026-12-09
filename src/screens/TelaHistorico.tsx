import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Download, History, RotateCcw, Search, X } from 'lucide-react';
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
    toast.success('CSV exportado', { description: `${movs.length} movimentações · ${arquivo.name}` });
  }

  async function redefinir() {
    if (!confirm('Apagar o histórico e voltar o inventário de teste ao estado inicial?')) return;
    await redefinirDemonstracao(db);
    toast.success('Demonstração redefinida', { description: 'Inventário de teste restaurado e histórico apagado.' });
  }

  return (
    <div className="pagina-estreita">
      <header className="titulo-tela">
        <h1>Histórico de movimentações</h1>
        <p className="nota" aria-live="polite">
          {todas === undefined
            ? 'Carregando…'
            : filtro.trim()
              ? `${movs.length} de ${todas.length} movimentações`
              : `${todas.length} movimentações registradas neste aparelho`}
        </p>
      </header>

      <div className="linha ferramentas">
        <div className="busca">
          <Search size={18} className="busca-icone" aria-hidden="true" />
          <input
            id="iFiltro"
            type="search"
            className="mono"
            inputMode="numeric"
            aria-label="Filtrar por número"
            placeholder="Filtrar por número"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          />
          {filtro && (
            <button className="busca-limpar" onClick={() => setFiltro('')} aria-label="Limpar filtro">
              <X size={16} />
            </button>
          )}
        </div>
        <button className="btn pri" onClick={exportar} disabled={!movs.length}>
          <Download size={18} /> Exportar CSV
        </button>
      </div>

      {todas && !movs.length ? (
        <div className="vazio">
          <History size={28} />
          <p>{filtro.trim() ? 'Nenhuma movimentação para este número.' : 'Nenhuma movimentação ainda. Leia uma etiqueta para começar.'}</p>
        </div>
      ) : (
        <ListaMovimentacoes movs={movs} />
      )}

      <div className="redefinir">
        <button className="btn fantasma" onClick={redefinir}>
          <RotateCcw size={16} /> Redefinir demonstração
        </button>
      </div>
    </div>
  );
}
