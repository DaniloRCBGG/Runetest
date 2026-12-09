import { useEffect, useState } from 'react';
import { History, House, ScanBarcode, Search, Tags, WifiOff, type LucideIcon } from 'lucide-react';
import { Toaster } from 'sonner';
import { useRota, type Rota } from './router';
import { TelaInicio } from './screens/TelaInicio';
import { TelaLeitor } from './screens/TelaLeitor';
import { TelaConsulta } from './screens/TelaConsulta';
import { TelaBem } from './screens/TelaBem';
import { TelaHistorico } from './screens/TelaHistorico';
import { TelaEtiquetas } from './screens/TelaEtiquetas';
import { NOME_APP, ORGAO } from './data/seed';

const ABAS: { tela: Rota['tela']; href: string; rotulo: string; Icone: LucideIcon }[] = [
  { tela: 'inicio', href: '#/', rotulo: 'Início', Icone: House },
  { tela: 'ler', href: '#/ler', rotulo: 'Ler', Icone: ScanBarcode },
  { tela: 'consulta', href: '#/consulta', rotulo: 'Consulta', Icone: Search },
  { tela: 'historico', href: '#/historico', rotulo: 'Histórico', Icone: History },
  { tela: 'etiquetas', href: '#/etiquetas', rotulo: 'Etiquetas', Icone: Tags },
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

function Marca() {
  return (
    <a className="marca" href="#/" aria-label={`${NOME_APP} — início`}>
      <span className="marca-simbolo" aria-hidden="true">
        <ScanBarcode size={20} strokeWidth={2.2} />
      </span>
      <span className="marca-texto">
        <span className="marca-nome">{NOME_APP}</span>
        <span className="marca-orgao">{ORGAO}</span>
      </span>
    </a>
  );
}

export function App() {
  const rota = useRota();
  const online = useOnline();
  const abaAtiva: Rota['tela'] = rota.tela === 'bem' ? 'consulta' : rota.tela;

  return (
    <>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="cabecalho">
        <div className="cabecalho-in">
          <Marca />
          <nav className="nav-topo" aria-label="Seções">
            {ABAS.map(({ tela, href, rotulo, Icone }) => (
              <a key={tela} href={href} aria-current={abaAtiva === tela ? 'page' : undefined}>
                <Icone size={17} />
                {rotulo}
              </a>
            ))}
          </nav>
          {!online && (
            <span className="selo selo-off" title="Os dados ficam salvos no aparelho">
              <WifiOff size={14} /> Sem internet
            </span>
          )}
        </div>
      </header>

      <main id="conteudo" className={`conteudo tela-${rota.tela}`}>
        {rota.tela === 'inicio' && <TelaInicio />}
        {rota.tela === 'ler' && <TelaLeitor />}
        {rota.tela === 'consulta' && <TelaConsulta selecionado={rota.numero} />}
        {rota.tela === 'bem' && <TelaBem key={rota.numero} lido={rota.numero} />}
        {rota.tela === 'historico' && <TelaHistorico filtroInicial={rota.filtro} />}
        {rota.tela === 'etiquetas' && <TelaEtiquetas />}
        <p className="rodape">Demonstração com dados fictícios · tudo fica salvo só neste aparelho</p>
      </main>

      <nav className="nav-baixo" aria-label="Seções">
        {ABAS.map(({ tela, href, rotulo, Icone }) => (
          <a key={tela} href={href} aria-current={abaAtiva === tela ? 'page' : undefined}>
            <span className="nav-icone">
              <Icone size={22} />
            </span>
            {rotulo}
          </a>
        ))}
      </nav>

      <Toaster position="top-center" richColors closeButton offset={76} mobileOffset={{ top: 72 }} />
    </>
  );
}
