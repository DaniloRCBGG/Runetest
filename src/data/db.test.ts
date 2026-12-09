import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BancoPatrimonio,
  buscarBem,
  confirmarNoLocal,
  redefinirDemonstracao,
  registrarAvaria,
  registrarSemCadastro,
  transferir,
} from './db';
import { BENS_INICIAIS } from './seed';

let n = 0;
const abertos: BancoPatrimonio[] = [];
function novoBanco() {
  const b = new BancoPatrimonio(`teste-${n++}`);
  abertos.push(b);
  return b;
}
afterEach(async () => {
  for (const b of abertos.splice(0)) await b.delete();
});

describe('banco local', () => {
  it('cria o cadastro fictício na primeira abertura', async () => {
    const banco = novoBanco();
    expect(await banco.bens.count()).toBe(BENS_INICIAIS.length);
    expect(BENS_INICIAIS.length).toBeGreaterThanOrEqual(10);
  });

  it('busca pelo número com e sem zeros à esquerda', async () => {
    const banco = novoBanco();
    expect((await buscarBem(banco, '0012345'))?.descricao).toBe('Cadeira giratória com braços');
    expect((await buscarBem(banco, '12345'))?.numero).toBe('0012345');
    expect((await buscarBem(banco, '00012345'))?.numero).toBe('0012345');
    expect(await buscarBem(banco, '0012345F')).toBeUndefined();
    expect(await buscarBem(banco, '')).toBeUndefined();
  });

  it('transferência muda a sala e grava origem e destino', async () => {
    const banco = novoBanco();
    const bem = (await buscarBem(banco, '0012345'))!;
    const m = await transferir(banco, bem, 'Almoxarifado');
    expect(m).toMatchObject({ acao: 'Transferência', origem: 'Sala 204 – Administração', destino: 'Almoxarifado' });
    expect((await banco.bens.get('0012345'))?.sala).toBe('Almoxarifado');
    await expect(transferir(banco, (await banco.bens.get('0012345'))!, 'Almoxarifado')).rejects.toThrow();
  });

  it('avaria muda o estado e guarda a observação; conferência não muda nada', async () => {
    const banco = novoBanco();
    const bem = (await buscarBem(banco, '0012347'))!;
    await confirmarNoLocal(banco, bem);
    await registrarAvaria(banco, bem, '  tela riscada ');
    expect((await banco.bens.get('0012347'))?.estado).toBe('Com avaria');
    const movs = await banco.movimentacoes.orderBy('id').toArray();
    expect(movs.map((m) => m.acao)).toEqual(['Conferência', 'Avaria']);
    expect(movs[0].origem).toBe(movs[0].destino);
    expect(movs[1].observacao).toBe('tela riscada');
  });

  it('bem sem cadastro passa a ser encontrado nas próximas leituras', async () => {
    const banco = novoBanco();
    await registrarSemCadastro(banco, '0099001', 'Arquivo', 'Ventilador de coluna');
    const bem = await buscarBem(banco, '99001');
    expect(bem).toMatchObject({ numero: '0099001', sala: 'Arquivo', semCadastro: true, tipo: 'outro' });
    await registrarSemCadastro(banco, '0099002', 'Arquivo', 'Cadeira sem etiqueta antiga', 'cadeira-fixa');
    expect((await buscarBem(banco, '0099002'))?.tipo).toBe('cadeira-fixa');
  });

  it('migra da versão 1: inventário novo com tipos, histórico mantido', async () => {
    const nome = `teste-migracao-${n++}`;
    const v1 = new Dexie(nome);
    v1.version(1).stores({ bens: 'numero, chave, sala', movimentacoes: '++id, quando, numero, chave' });
    await v1.table('bens').add({ numero: '0099999', chave: '99999', descricao: 'Projetor antigo', sala: 'Arquivo' });
    await v1.table('movimentacoes').add({ quando: 1, numero: '0099999', chave: '99999', acao: 'Conferência', origem: 'Arquivo', destino: 'Arquivo', descricao: 'Projetor antigo' });
    v1.close();

    const banco = new BancoPatrimonio(nome);
    abertos.push(banco);
    expect(await banco.bens.count()).toBe(BENS_INICIAIS.length);
    expect(await banco.bens.get('0099999')).toBeUndefined();
    expect((await banco.bens.get('0013003'))?.tipo).toBe('mesa-l');
    expect(await banco.bens.where('tipo').equals('resma').count()).toBe(4);
    expect(await banco.movimentacoes.count()).toBe(1);
  });

  it('redefinir volta ao cadastro inicial e limpa o histórico', async () => {
    const banco = novoBanco();
    await transferir(banco, (await buscarBem(banco, '0012345'))!, 'Arquivo');
    await registrarSemCadastro(banco, '0099001', 'Arquivo', '');
    await redefinirDemonstracao(banco);
    expect(await banco.movimentacoes.count()).toBe(0);
    expect(await banco.bens.count()).toBe(BENS_INICIAIS.length);
    expect((await banco.bens.get('0012345'))?.sala).toBe('Sala 204 – Administração');
  });
});
