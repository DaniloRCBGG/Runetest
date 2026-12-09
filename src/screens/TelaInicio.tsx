import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CircleAlert, History, ScanBarcode, Search, Tags, Warehouse } from 'lucide-react';
import { situacao } from '../almox/estoque';
import { db } from '../data/db';
import { contarPorGrupo } from '../data/inventario';
import { NOME_APP, ORGAO } from '../data/seed';
import type { Tipo } from '../data/types';
import { Holograma } from '../holograma/Holograma';
import { IconeTipo } from '../components/IconeTipo';

const VITRINE: Tipo[] = ['cadeira-giratoria', 'mesa-l', 'resma', 'mesa-circular', 'toner', 'cadeira-fixa', 'mesa-reta', 'caixa'];

function inicioDoDia() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function TelaInicio() {
  const reduzir = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduzir) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % VITRINE.length), 6000);
    return () => window.clearInterval(t);
  }, [reduzir]);

  const resumo = useLiveQuery(async () => {
    const bens = await db.bens.toArray();
    const hoje = await db.movimentacoes.where('quando').aboveOrEqual(inicioDoDia()).count();
    const repor = (await db.materiais.toArray()).filter((m) => situacao(m.saldo, m.estoqueMinimo) !== 'ok').length;
    const pendentes = (await db.despachos.where('status').equals('transito').count()) + (await db.entradas.where('status').equals('aguardando').count());
    return { total: bens.length, grupos: contarPorGrupo(bens), hoje, repor, pendentes };
  }, []);

  const entrada = (atraso: number) =>
    reduzir
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay: atraso, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="inicio">
      <section className="heroi" aria-labelledby="hBoasVindas">
        <div className="heroi-holo">
          <Holograma tipo={VITRINE[i]} legenda="inventário de teste" />
        </div>

        <div className="heroi-texto">
          <motion.p className="sobretitulo" {...entrada(0)}>
            {ORGAO} · Patrimônio
          </motion.p>
          <motion.h1 id="hBoasVindas" {...entrada(0.05)}>
            Bem-vindo ao <span className="destaque">{NOME_APP}</span>
          </motion.h1>
          <motion.p className="chamada" {...entrada(0.1)}>
            Deseja ler uma etiqueta ou fazer uma consulta?
          </motion.p>

          <div className="escolhas">
            <motion.a href="#/ler" className="escolha escolha-pri" whileTap={{ scale: 0.98 }} {...entrada(0.16)}>
              <span className="escolha-icone">
                <ScanBarcode size={26} />
              </span>
              <span className="escolha-texto">
                <strong>Ler etiqueta</strong>
                <span>Aponte a câmera para o código de barras</span>
              </span>
              <ArrowRight className="escolha-seta" size={20} />
            </motion.a>
            <motion.a href="#/consulta" className="escolha" whileTap={{ scale: 0.98 }} {...entrada(0.22)}>
              <span className="escolha-icone">
                <Search size={26} />
              </span>
              <span className="escolha-texto">
                <strong>Fazer uma consulta</strong>
                <span>Pesquise o inventário por número, tipo ou sala</span>
              </span>
              <ArrowRight className="escolha-seta" size={20} />
            </motion.a>
            <motion.a href="#/almox" className="escolha escolha-sec" whileTap={{ scale: 0.98 }} {...entrada(0.28)}>
              <span className="escolha-icone">
                <Warehouse size={22} />
              </span>
              <span className="escolha-texto">
                <strong>Almoxarifado</strong>
                <span>Despachar para servidores e receber novas levas</span>
              </span>
              {resumo?.pendentes ? (
                <span className="escolha-badge" title="Despachos em trânsito e levas aguardando conferência">
                  {resumo.pendentes} pendentes
                </span>
              ) : (
                <ArrowRight className="escolha-seta" size={20} />
              )}
            </motion.a>
          </div>
        </div>
      </section>

      <motion.section className="numeros" aria-label="Resumo do inventário" {...entrada(0.3)}>
        <a className="numero-card" href="#/consulta">
          <span className="numero-valor">{resumo?.total ?? '–'}</span>
          <span className="numero-rotulo">bens no inventário</span>
        </a>
        {(
          [
            ['cadeiras', 'cadeira-giratoria', 'cadeiras'],
            ['mesas', 'mesa-l', 'mesas'],
            ['resmas', 'resma', 'caixas de resmas'],
          ] as const
        ).map(([g, tipo, rotulo]) => (
          <a key={g} className="numero-card" href="#/consulta">
            <span className="numero-valor">
              <IconeTipo tipo={tipo} size={20} /> {resumo?.grupos[g] ?? '–'}
            </span>
            <span className="numero-rotulo">{rotulo}</span>
          </a>
        ))}
        <a className="numero-card" href="#/historico">
          <span className="numero-valor">
            <History size={20} /> {resumo?.hoje ?? '–'}
          </span>
          <span className="numero-rotulo">movimentações hoje</span>
        </a>
        <a className={`numero-card${resumo?.repor ? ' numero-alerta' : ''}`} href="#/almox">
          <span className="numero-valor">
            <CircleAlert size={20} /> {resumo?.repor ?? '–'}
          </span>
          <span className="numero-rotulo">materiais a repor</span>
        </a>
        <a className="numero-card numero-card-link" href="#/etiquetas">
          <span className="numero-valor">
            <Tags size={20} />
          </span>
          <span className="numero-rotulo">etiquetas de teste</span>
        </a>
      </motion.section>
    </div>
  );
}
