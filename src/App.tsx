import { useEffect, useState } from 'react';
import { useRota, type Rota } from './router';
import { TelaLeitor } from './screens/TelaLeitor';
import { TelaBem } from './screens/TelaBem';
import { TelaHistorico } from './screens/TelaHistorico';
import { TelaEtiquetas } from './screens/TelaEtiquetas';
import { ORGAO } from './data/seed';

const ABAS: { tela: Rota['tela']; href: string; rotulo: string; icone: string }[] = [
  { tela: 'ler', href: '#/', rotulo: 'Ler', icone: 'M3 5v14M6 5v14M10 5v14M13 5v14M17 5v14M21 5v14' },
  { tela: 'historico', href: '#/historico', rotulo: 'Histórico', icone: 'M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 4v4h-4' },
  { tela: 'etiquetas', href: '#/etiquetas', rotulo: 'Etiquetas', icone: 'M4 4h10l6 6v10H4zM14 4v6h6' },
];

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function App() {
  const rota = useRota();
  const online = useOnline();
  const abaAtiva = rota.tela === 'bem' ? 'ler' : rota.tela;

  return (
    <>
      <header className="topo">
        <div className="wrap topo-in">
          <div>
            <div className="sobre">{ORGAO} · Patrimônio</div>
            <h1>Leitor de Patrimônio</h1>
          </div>
          {!online && <span className="selo selo-off" title="Os dados ficam salvos no aparelho">Sem internet</span>}
        </div>
      </header>

      <main className="wrap">
        {rota.tela === 'ler' && <TelaLeitor />}
        {rota.tela === 'bem' && <TelaBem key={rota.numero} lido={rota.numero} />}
        {rota.tela === 'historico' && <TelaHistorico filtroInicial={rota.filtro} />}
        {rota.tela === 'etiquetas' && <TelaEtiquetas />}
        <p className="nota rodape">Demonstração com dados fictícios. Tudo fica salvo só neste aparelho.</p>
      </main>

      <nav className="abas" aria-label="Seções">
        {ABAS.map((a) => (
          <a key={a.tela} href={a.href} aria-current={abaAtiva === a.tela ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={a.icone} />
            </svg>
            {a.rotulo}
          </a>
        ))}
      </nav>
    </>
  );
}
