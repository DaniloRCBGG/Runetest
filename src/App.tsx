import { useEffect, useState } from 'react';
import { History, House, ScanBarcode, Search, Tags, Warehouse, WifiOff, type LucideIcon } from 'lucide-react';
import { Toaster } from 'sonner';
import { useRota, type Rota } from './router';
import { TelaInicio } from './screens/TelaInicio';
import { TelaLeitor } from './screens/TelaLeitor';
import { TelaConsulta } from './screens/TelaConsulta';
import { TelaBem } from './screens/TelaBem';
import { TelaHistorico } from './screens/TelaHistorico';
import { TelaEtiquetas } from './screens/TelaEtiquetas';
import { NOME_APP, ORGAO } from './data/seed';
import { TelaAlmox } from './screens/almox/TelaAlmox';
import { TelaMaterial } from './screens/almox/TelaMaterial';
import { TelaDespachar } from './screens/almox/TelaDespachar';
import { TelaGuia } from './screens/almox/TelaGuia';
import { TelaReceber } from './screens/almox/TelaReceber';
import { TelaEntrada } from './screens/almox/TelaEntrada';

const ABAS: { tela: Rota['tela']; href: string; rotulo: string; curto?: string; Icone: LucideIcon; soTopo?: boolean }[] = [
  { tela: 'inicio', href: '#/', rotulo: 'Início', Icone: House },
  { tela: 'ler', href: '#/ler', rotulo: 'Ler', Icone: ScanBarcode },
  { tela: 'consulta', href: '#/consulta', rotulo: 'Consulta', Icone: Search },
  { tela: 'almox', href: '#/almox', rotulo: 'Almoxarifado', curto: 'Almox.', Icone: Warehouse },
  { tela: 'historico', href: '#/historico', rotulo: 'Histórico', Icone: History },
  { tela: 'etiquetas', href: '#/etiquetas', rotulo: 'Etiquetas', Icone: Tags, soTopo: true },
];

/** Aba destacada na navegação para cada tela. */
function abaDe(rota: Rota): Rota['tela'] {
  switch (rota.tela) {
    case 'bem':
      return 'consulta';
    case 'material':
    case 'despachar':
    case 'guia':
    case 'receber':
    case 'entrada':
      return 'almox';
    default:
      return rota.tela;
  }
}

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
  const abaAtiva = abaDe(rota);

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
        {rota.tela === 'etiquetas' && <TelaEtiquetas key={rota.numero} inicial={rota.numero} />}
        {rota.tela === 'almox' && <TelaAlmox aba={rota.aba} />}
        {rota.tela === 'material' && <TelaMaterial key={rota.codigo} codigo={rota.codigo} />}
        {rota.tela === 'despachar' && <TelaDespachar key={rota.item} itemInicial={rota.item} />}
        {rota.tela === 'guia' && <TelaGuia key={rota.id} id={rota.id} />}
        {rota.tela === 'receber' && <TelaReceber key={rota.cnpj} cnpjInicial={rota.cnpj} />}
        {rota.tela === 'entrada' && <TelaEntrada key={rota.id} id={rota.id} />}
        <p className="rodape">Demonstração com dados fictícios · tudo fica salvo só neste aparelho</p>
      </main>

      <nav className="nav-baixo" aria-label="Seções">
        {ABAS.filter((a) => !a.soTopo).map(({ tela, href, rotulo, curto, Icone }) => (
          <a key={tela} href={href} aria-current={abaAtiva === tela ? 'page' : undefined} aria-label={rotulo}>
            <span className="nav-icone">
              <Icone size={22} />
            </span>
            {curto ?? rotulo}
          </a>
        ))}
      </nav>

      <Toaster position="top-center" richColors closeButton offset={76} mobileOffset={{ top: 72 }} />
    </>
  );
}
