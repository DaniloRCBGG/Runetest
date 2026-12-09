import type { Estado } from '../data/types';

const CLASSE: Record<Estado, string> = {
  Novo: 'selo-novo',
  Bom: 'selo-bom',
  Regular: 'selo-regular',
  'Com avaria': 'selo-avaria',
  'Não informado': 'selo-neutro',
};

export function SeloEstado({ estado, semCadastro }: { estado: Estado; semCadastro?: boolean }) {
  return (
    <span className="selos">
      {semCadastro && <span className="selo selo-avaria">sem cadastro</span>}
      <span className={`selo ${CLASSE[estado]}`}>{estado}</span>
    </span>
  );
}
