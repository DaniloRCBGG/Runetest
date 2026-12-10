import { motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import type { Candidato } from '../scanner/candidates';
import type { Bem } from '../data/types';
import { IconeTipo } from './IconeTipo';
import { MiniFoto } from '../fotos/componentes';

/** Um número candidato no formato de plaqueta de patrimônio. */
export function Placa({ candidato, bem, aoEscolher, ordem }: { candidato: Candidato; bem: Bem | undefined; aoEscolher: () => void; ordem: number }) {
  const reduzir = useReducedMotion();
  const outroNumero = bem && bem.numero !== candidato.texto;
  return (
    <motion.div
      className={`placa${bem ? ' placa-ok' : ''}`}
      initial={reduzir ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: ordem * 0.07, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="placa-num">{candidato.texto}</div>
      <button className="btn confirma placa-btn" onClick={aoEscolher} aria-label={`Confere: ${candidato.texto}`}>
        <Check size={20} strokeWidth={2.6} /> Confere
      </button>
      <div className="placa-info">
        {bem ? (
          <>
            <span className="selo selo-bom">
              {bem.semCadastro ? 'registrado em campo' : 'cadastrado'}
              {outroNumero && <> · {bem.numero}</>}
            </span>
            <span className="placa-desc">
              {bem.fotoCapa !== undefined ? <MiniFoto bem={bem} ampliar classe="mini-placa" /> : <IconeTipo tipo={bem.tipo} size={16} />} {bem.descricao}
            </span>
          </>
        ) : (
          <span className="selo selo-avaria">não cadastrado</span>
        )}
      </div>
      <div className="placa-por">
        Lido por {candidato.decodificadores.join(' · ')}
        {candidato.vezes > 1 && <> ({candidato.vezes}×)</>}
      </div>
    </motion.div>
  );
}
