import { Encontro, Presenca } from '../types';

/**
 * Converte 'AAAA-MM-DD' em data LOCAL. `new Date('2026-05-09')` é lida como
 * meia-noite UTC e, no Brasil (UTC-3), vira 08/05: as colunas do histórico
 * apareciam com um dia a menos.
 */
export const dataLocal = (iso: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(iso);
};

export const diaMes = (iso: string): string => {
  const d = dataLocal(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export interface Estatistica {
  presencas: number;
  faltas: number;
  justificadas: number;
  /** null quando não há presença nem falta registrada: não existe porcentagem. */
  percentual: number | null;
}

/**
 * Frequência = presenças / (presenças + faltas), só nos encontros da turma
 * em que houve registro para a pessoa. Falta justificada não entra na conta
 * (não penaliza nem soma). Antes o cálculo exigia o encontro marcado como
 * "concluído", que quase nunca é marcado, e devolvia 100% quando a conta dava zero.
 */
export const estatisticaDe = (
  participanteId: string,
  encontrosDaTurma: Encontro[],
  presencas: Presenca[]
): Estatistica => {
  const ids = new Set(encontrosDaTurma.map(e => e.id));
  let p = 0, f = 0, j = 0;
  for (const r of presencas) {
    if (r.catequizando_id !== participanteId || !ids.has(r.encontro_id)) continue;
    if (r.status === 'P') p++;
    else if (r.status === 'F') f++;
    else if (r.status === 'J') j++;
  }
  return { presencas: p, faltas: f, justificadas: j, percentual: p + f > 0 ? Math.round((p / (p + f)) * 100) : null };
};

/** Nome sem acento, sem caixa e sem espaços duplicados, para achar cadastros repetidos. */
export const chaveNome = (nome: string): string =>
  (nome || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
