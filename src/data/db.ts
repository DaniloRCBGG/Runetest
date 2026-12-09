import Dexie, { type Table } from 'dexie';
import { BENS_INICIAIS } from './seed';
import { chaveTombamento } from './lookup';
import type { Acao, Bem, Movimentacao, Tipo } from './types';

export class BancoPatrimonio extends Dexie {
  bens!: Table<Bem, string>;
  movimentacoes!: Table<Movimentacao, number>;

  constructor(nome = 'leitor-patrimonio') {
    super(nome);
    this.version(1).stores({
      bens: 'numero, chave, sala',
      movimentacoes: '++id, quando, numero, chave',
    });
    // v2: bens ganham tipo (ícone e holograma) e o inventário de teste muda.
    // Quem já usava a v1 recebe o inventário novo; o histórico é mantido.
    this.version(2)
      .stores({ bens: 'numero, chave, sala, tipo' })
      .upgrade(async (tx) => {
        await tx.table('bens').clear();
        await tx.table('bens').bulkAdd(BENS_INICIAIS.map((b) => ({ ...b })));
      });
    this.on('populate', (tx) => tx.table('bens').bulkAdd(BENS_INICIAIS.map((b) => ({ ...b }))));
  }
}

export const db = new BancoPatrimonio();

/** Busca no IndexedDB com a mesma regra de encontrarBem: exato, depois chave. */
export async function buscarBem(banco: BancoPatrimonio, texto: string): Promise<Bem | undefined> {
  const t = texto.trim();
  if (!t) return undefined;
  const exato = await banco.bens.get(t);
  if (exato) return exato;
  const chave = chaveTombamento(t);
  if (!chave) return undefined;
  return banco.bens.where('chave').equals(chave).first();
}

function mov(bem: Bem, acao: Acao, destino: string, observacao?: string): Movimentacao {
  return {
    quando: Date.now(),
    numero: bem.numero,
    chave: bem.chave,
    acao,
    origem: bem.sala,
    destino,
    descricao: bem.descricao,
    ...(observacao ? { observacao } : {}),
  };
}

export async function confirmarNoLocal(banco: BancoPatrimonio, bem: Bem): Promise<Movimentacao> {
  const m = mov(bem, 'Conferência', bem.sala);
  m.id = await banco.movimentacoes.add(m);
  return m;
}

export async function transferir(banco: BancoPatrimonio, bem: Bem, destino: string): Promise<Movimentacao> {
  if (destino === bem.sala) throw new Error('O destino é o mesmo local atual.');
  return banco.transaction('rw', banco.bens, banco.movimentacoes, async () => {
    const m = mov(bem, 'Transferência', destino);
    await banco.bens.update(bem.numero, { sala: destino });
    m.id = await banco.movimentacoes.add(m);
    return m;
  });
}

export async function registrarAvaria(banco: BancoPatrimonio, bem: Bem, observacao: string): Promise<Movimentacao> {
  return banco.transaction('rw', banco.bens, banco.movimentacoes, async () => {
    const m = mov(bem, 'Avaria', bem.sala, observacao.trim());
    await banco.bens.update(bem.numero, { estado: 'Com avaria' });
    m.id = await banco.movimentacoes.add(m);
    return m;
  });
}

/**
 * Bem encontrado em campo que não está no cadastro: entra no cadastro local
 * marcado como "sem cadastro", para as próximas leituras o reconhecerem.
 */
export async function registrarSemCadastro(
  banco: BancoPatrimonio,
  texto: string,
  sala: string,
  descricao: string,
  tipo: Tipo = 'outro',
): Promise<Movimentacao> {
  const numero = texto.trim();
  if (!numero) throw new Error('Número vazio.');
  const bem: Bem = {
    numero,
    chave: chaveTombamento(numero),
    tipo,
    descricao: descricao.trim() || 'Bem sem cadastro',
    sala,
    responsavel: 'A definir',
    estado: 'Não informado',
    semCadastro: true,
  };
  return banco.transaction('rw', banco.bens, banco.movimentacoes, async () => {
    await banco.bens.put(bem);
    const m = mov(bem, 'Sem cadastro', sala);
    m.id = await banco.movimentacoes.add(m);
    return m;
  });
}

/** Volta o cadastro ao estado inicial e apaga o histórico (para gravar outra demonstração). */
export async function redefinirDemonstracao(banco: BancoPatrimonio): Promise<void> {
  await banco.transaction('rw', banco.bens, banco.movimentacoes, async () => {
    await banco.movimentacoes.clear();
    await banco.bens.clear();
    await banco.bens.bulkAdd(BENS_INICIAIS.map((b) => ({ ...b })));
  });
}
