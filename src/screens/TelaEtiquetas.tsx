import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Printer } from 'lucide-react';
import { db } from '../data/db';
import { Etiqueta } from '../components/Etiqueta';
import { FORMATOS, type FormatoEtiqueta } from '../components/etiqueta';

export function TelaEtiquetas({ inicial = '' }: { inicial?: string }) {
  const bens = useLiveQuery(() => db.bens.orderBy('numero').filter((b) => !b.semCadastro).toArray(), []);
  const [formato, setFormato] = useState<FormatoEtiqueta>('CODE39');
  const [escolhido, setEscolhido] = useState(inicial);
  const um = bens?.find((b) => b.numero === escolhido);

  return (
    <div>
      <header className="titulo-tela nao-imprimir">
        <h1>Etiquetas de teste</h1>
        <p className="nota">
          Abra no computador e leia com o celular para gravar a demonstração, ou imprima a folha. Em “Code 39 + dígito
          verificador” o leitor oferece dois números e o funcionário escolhe o que confere.
        </p>
      </header>

      <div className="painel-filtros nao-imprimir">
        <label className="acao-grupo">
          Bem
          <select value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
            <option value="">Todos (folha)</option>
            {bens?.map((b) => (
              <option key={b.numero} value={b.numero}>
                {b.numero} · {b.descricao}
              </option>
            ))}
          </select>
        </label>
        <label className="acao-grupo">
          Formato
          <select value={formato} onChange={(e) => setFormato(e.target.value as FormatoEtiqueta)}>
            {FORMATOS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" onClick={() => window.print()}>
          <Printer size={18} /> Imprimir
        </button>
      </div>

      {um ? (
        <div className="etiqueta-grande">
          <Etiqueta numero={um.numero} descricao={um.descricao} tipo={um.tipo} formato={formato} modulo={3} />
        </div>
      ) : (
        <div className="folha">
          {bens?.map((b) => <Etiqueta key={b.numero} numero={b.numero} tipo={b.tipo} formato={formato} />)}
        </div>
      )}
    </div>
  );
}
