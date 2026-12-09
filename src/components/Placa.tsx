import type { Candidato } from '../scanner/candidates';
import type { Bem } from '../data/types';

/** Um número candidato no formato de plaqueta de patrimônio. */
export function Placa({ candidato, bem, aoEscolher }: { candidato: Candidato; bem: Bem | undefined; aoEscolher: () => void }) {
  const outroNumero = bem && bem.numero !== candidato.texto;
  return (
    <div className="placa">
      <div className="placa-num mono">{candidato.texto}</div>
      <button className="btn pri placa-btn" onClick={aoEscolher} aria-label={`Confere: ${candidato.texto}`}>
        Confere
      </button>
      <div className="placa-info">
        {bem ? (
          <span className="selo">
            {bem.semCadastro ? 'registrado em campo' : 'cadastrado'}
            {outroNumero && <> · {bem.numero}</>}
          </span>
        ) : (
          <span className="selo selo-no">não cadastrado</span>
        )}
        {bem && <span className="placa-desc">{bem.descricao}</span>}
      </div>
      <div className="placa-por">
        Lido por {candidato.decodificadores.join(' · ')}
        {candidato.vezes > 1 && <> ({candidato.vezes}×)</>}
      </div>
    </div>
  );
}
