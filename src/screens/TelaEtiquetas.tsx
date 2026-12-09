import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../data/db';
import { Etiqueta } from '../components/Etiqueta';
import { FORMATOS, type FormatoEtiqueta } from '../components/etiqueta';

export function TelaEtiquetas() {
  const bens = useLiveQuery(() => db.bens.orderBy('numero').filter((b) => !b.semCadastro).toArray(), []);
  const [formato, setFormato] = useState<FormatoEtiqueta>('CODE39');
  const [escolhido, setEscolhido] = useState('');
  const um = bens?.find((b) => b.numero === escolhido);

  return (
    <section aria-labelledby="hEtq" className="sem-margem">
      <h2 id="hEtq">Etiquetas de teste</h2>
      <p className="nota nao-imprimir">
        Abra esta tela no computador e leia com o celular para gravar a demonstração, ou imprima a folha. Escolha
        “Code 39 + dígito verificador” para ver o leitor oferecer dois números e o funcionário escolher o que confere.
      </p>
      <div className="linha filtros-etq nao-imprimir">
        <label className="grupo">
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
        <label className="grupo">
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
          Imprimir
        </button>
      </div>

      {um ? (
        <div className="etiqueta-grande">
          <Etiqueta numero={um.numero} descricao={um.descricao} formato={formato} modulo={3} />
        </div>
      ) : (
        <div className="folha">
          {bens?.map((b) => <Etiqueta key={b.numero} numero={b.numero} formato={formato} />)}
        </div>
      )}
    </section>
  );
}
