import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Turma, UserRole } from '../types';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';
import { usePastoral } from './PastoralContext';
import { IdentidadeSegmento, identidadeDoSegmento, ehSegmentoConhecido, chaveSegmento } from '../services/identidade';

/** Turma escolhida fica guardada para todas as abas abrirem nela e para lembrar na próxima visita. */
export const TURMA_KEY = 'vinculum:turma';

interface TurmaAtivaValue {
  /** Turmas que esta pessoa pode ver: coordenador vê todas da comunidade, líder só as dele. */
  turmasVisiveis: Turma[];
  turmaId: string;
  turma?: Turma;
  setTurmaId: (id: string) => void;
  /** Segmento da página: o da turma ativa, ou o do perfil de quem entrou. */
  segmento: IdentidadeSegmento;
  segmentoDaTurma: (t?: Turma) => IdentidadeSegmento;
  /** Nome curto da turma, sem repetir o segmento (ex.: "Sábado · 09:00" dentro de Perseverança). */
  nomeTurma: (t?: Turma) => string;
}

const TurmaAtivaContext = createContext<TurmaAtivaValue | undefined>(undefined);

export const TurmaAtivaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { turmas, catequistas } = useData();
  const veTodas = user?.role === UserRole.COORDENADOR || user?.role === UserRole.ADMIN;

  const turmasVisiveis = useMemo(
    () => (veTodas ? turmas : turmas.filter(t => catequistas.some(c => c.email === user?.email && c.turma_id === t.id))),
    [veTodas, turmas, catequistas, user?.email]
  );

  const [turmaId, setTurmaIdState] = useState<string>(() => {
    try { return localStorage.getItem(TURMA_KEY) || ''; } catch { return ''; }
  });

  // Turma guardada que esta pessoa não vê mais (trocou de login, turma apagada): cai na primeira visível.
  useEffect(() => {
    if (turmasVisiveis.length && !turmasVisiveis.some(t => t.id === turmaId)) setTurmaIdState(turmasVisiveis[0].id);
  }, [turmasVisiveis, turmaId]);

  const setTurmaId = useCallback((id: string) => {
    setTurmaIdState(id);
    try { if (id) localStorage.setItem(TURMA_KEY, id); } catch { /* sem armazenamento: segue sem lembrar */ }
  }, []);

  const turma = turmasVisiveis.find(t => t.id === turmaId);

  const segmentoDaTurma = useCallback((t?: Turma) => {
    if (t && ehSegmentoConhecido(t.etapa_nome)) return identidadeDoSegmento(t.etapa_nome);
    return identidadeDoSegmento(t?.pastoral_type || user?.pastoral_type);
  }, [user?.pastoral_type]);

  const nomeTurma = useCallback((t?: Turma) => {
    if (!t) return '';
    const quando = [t.dia_encontro, t.horario].filter(Boolean).join(' · ');
    const etapaRepeteSegmento = chaveSegmento(t.etapa_nome || '') === chaveSegmento(segmentoDaTurma(t).nome);
    if (etapaRepeteSegmento) return quando || t.etapa_nome || 'Turma';
    return [t.etapa_nome, t.dia_encontro].filter(Boolean).join(' · ') || 'Turma';
  }, [segmentoDaTurma]);

  const segmento = useMemo(() => segmentoDaTurma(turma), [segmentoDaTurma, turma]);

  // As palavras do app (Catequizandos, Jovens, Músicos...) seguem o segmento da tela.
  const { setSegmento } = usePastoral();
  useEffect(() => { setSegmento(segmento.nome); }, [segmento.nome, setSegmento]);
  useEffect(() => () => setSegmento(null), [setSegmento]);

  return (
    <TurmaAtivaContext.Provider value={{ turmasVisiveis, turmaId, turma, setTurmaId, segmento, segmentoDaTurma, nomeTurma }}>
      {children}
    </TurmaAtivaContext.Provider>
  );
};

export const useTurmaAtiva = () => {
  const ctx = useContext(TurmaAtivaContext);
  if (!ctx) throw new Error('useTurmaAtiva precisa estar dentro de TurmaAtivaProvider');
  return ctx;
};
