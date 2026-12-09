import { useState, type FormEvent } from 'react';
import { irPara, linkBem } from '../router';

export function DigitarNumero() {
  const [valor, setValor] = useState('');
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const t = valor.trim();
    if (t) irPara(linkBem(t));
  };
  return (
    <form className="manual" onSubmit={enviar}>
      <label htmlFor="iManual">Etiqueta ilegível? Digite o número:</label>
      <div className="linha">
        <input
          id="iManual"
          className="mono"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="search"
          placeholder="0012345"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
        <button className="btn" type="submit" disabled={!valor.trim()}>
          Buscar
        </button>
      </div>
    </form>
  );
}
