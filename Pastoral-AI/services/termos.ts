/**
 * Palavras que o app usa em cada segmento (Catequizando, Jovem, Músico, Dizimista...).
 *
 * Um dicionário de termos por segmento, sem lógica própria por segmento: o app lê daqui.
 * Segmento novo ou "Outro" usa TERMOS_PADRAO (Participantes, Encontros, Líderes, Grupos).
 * Catequese, Perseverança e Pastoral Cristã reaproveitam as configurações que já existiam.
 */
import { PastoralConfig, PastoralLabels, PastoralType } from '../types';
import { PASTORAL_CONFIGS } from '../constants';
import { nomeDoSegmento, chaveSegmento } from './identidade';

export interface TermosSegmento {
  /** Usa as palavras e etapas de uma pastoral que já existe no app. */
  base?: PastoralType;
  participante?: string;
  participantes?: string;
  /** "Nova família atendida" em vez de "Novo família atendida". */
  participanteFeminino?: boolean;
  lider?: string;
  lideres?: string;
  liderFeminino?: boolean;
  turma?: string;
  turmas?: string;
  encontro?: string;
  encontros?: string;
  etapasDisponiveis?: string[];
}

export const TERMOS_PADRAO = {
  participante: 'Participante', participantes: 'Participantes',
  lider: 'Líder', lideres: 'Líderes',
  turma: 'Grupo', turmas: 'Grupos',
  encontro: 'Encontro', encontros: 'Encontros',
};

export const TERMOS_POR_SEGMENTO: Record<string, TermosSegmento> = {
  'Catequese': { base: PastoralType.CATEQUESE },
  'Perseverança': { base: PastoralType.CATEQUESE },
  'Pastoral do Batismo': { participante: 'Participante', participantes: 'Pais e padrinhos', lider: 'Agente do Batismo', lideres: 'Agentes do Batismo', turma: 'Turma', turmas: 'Turmas', encontro: 'Encontro de preparação', encontros: 'Encontros de preparação' },
  'Grupo de Jovens': { participante: 'Jovem', participantes: 'Jovens', lider: 'Líder', lideres: 'Líderes', turma: 'Grupo', turmas: 'Grupos', encontro: 'Encontro', encontros: 'Encontros' },
  'Coroinhas e Acólitos': { participante: 'Coroinha', participantes: 'Coroinhas e acólitos', lider: 'Formador', lideres: 'Formadores', turma: 'Turma', turmas: 'Turmas', encontro: 'Formação', encontros: 'Formações' },
  'Liturgia': { participante: 'Membro da equipe', participantes: 'Membros das equipes', lider: 'Coordenador de equipe', lideres: 'Coordenadores de equipe', turma: 'Equipe', turmas: 'Equipes', encontro: 'Reunião', encontros: 'Reuniões' },
  'Ministério de Música': { participante: 'Músico', participantes: 'Músicos', lider: 'Regente', lideres: 'Regentes', turma: 'Grupo', turmas: 'Grupos', encontro: 'Ensaio', encontros: 'Ensaios' },
  'Ministros Extraordinários da Comunhão': { participante: 'Ministro', participantes: 'Ministros', lider: 'Coordenador de escala', lideres: 'Coordenadores de escala', turma: 'Equipe', turmas: 'Equipes', encontro: 'Reunião', encontros: 'Reuniões' },
  'Leitores e Comentaristas': { participante: 'Leitor', participantes: 'Leitores', lider: 'Coordenador', lideres: 'Coordenadores', turma: 'Equipe', turmas: 'Equipes', encontro: 'Ensaio', encontros: 'Ensaios' },
  'Pastoral Familiar': { participante: 'Casal', participantes: 'Casais', lider: 'Casal coordenador', lideres: 'Casais coordenadores', turma: 'Grupo', turmas: 'Grupos', encontro: 'Encontro', encontros: 'Encontros' },
  'Preparação para o Matrimônio': { participante: 'Casal de noivos', participantes: 'Casais de noivos', lider: 'Casal palestrante', lideres: 'Casais palestrantes', turma: 'Turma', turmas: 'Turmas', encontro: 'Encontro', encontros: 'Encontros' },
  'Pastoral Cristã': { base: PastoralType.PASTORAL_CRISTA },
  'Grupos de Oração': { participante: 'Participante', participantes: 'Participantes', lider: 'Coordenador de grupo', lideres: 'Coordenadores de grupo', turma: 'Grupo', turmas: 'Grupos', encontro: 'Reunião de oração', encontros: 'Reuniões de oração' },
  'Pastoral da Acolhida': { participante: 'Acolhedor', participantes: 'Acolhedores', lider: 'Coordenador', lideres: 'Coordenadores', turma: 'Equipe', turmas: 'Equipes', encontro: 'Reunião', encontros: 'Reuniões' },
  'Pastoral da Comunicação': { participante: 'Agente da Pascom', participantes: 'Agentes da Pascom', lider: 'Coordenador', lideres: 'Coordenadores', turma: 'Equipe', turmas: 'Equipes', encontro: 'Reunião', encontros: 'Reuniões' },
  'Pastoral da Criança': { participante: 'Criança acompanhada', participantes: 'Crianças acompanhadas', participanteFeminino: true, lider: 'Líder', lideres: 'Líderes', turma: 'Grupo', turmas: 'Grupos', encontro: 'Celebração da Vida', encontros: 'Celebrações da Vida' },
  'Pastoral da Pessoa Idosa': { participante: 'Pessoa idosa', participantes: 'Pessoas idosas', participanteFeminino: true, lider: 'Líder', lideres: 'Líderes', turma: 'Grupo', turmas: 'Grupos', encontro: 'Visita', encontros: 'Visitas' },
  'Pastoral da Saúde': { participante: 'Pessoa visitada', participantes: 'Pessoas visitadas', participanteFeminino: true, lider: 'Agente da Saúde', lideres: 'Agentes da Saúde', turma: 'Equipe', turmas: 'Equipes', encontro: 'Visita', encontros: 'Visitas' },
  'Ação Social': { participante: 'Família atendida', participantes: 'Famílias atendidas', participanteFeminino: true, lider: 'Voluntário', lideres: 'Voluntários', turma: 'Equipe', turmas: 'Equipes', encontro: 'Atendimento', encontros: 'Atendimentos' },
  'Dízimo': { participante: 'Dizimista', participantes: 'Dizimistas', lider: 'Agente do Dízimo', lideres: 'Agentes do Dízimo', turma: 'Equipe', turmas: 'Equipes', encontro: 'Reunião', encontros: 'Reuniões' },
  'Conselho Pastoral': { participante: 'Conselheiro', participantes: 'Conselheiros', lider: 'Secretário', lideres: 'Secretários', turma: 'Conselho', turmas: 'Conselhos', encontro: 'Reunião', encontros: 'Reuniões' },
};

const novo = (termo: string, feminino?: boolean) => `${feminino ? 'Nova' : 'Novo'} ${termo}`;

export function termosDoSegmento(valor?: string | null): TermosSegmento {
  const nome = nomeDoSegmento(valor);
  const chave = Object.keys(TERMOS_POR_SEGMENTO).find(k => chaveSegmento(k) === chaveSegmento(nome));
  return chave ? TERMOS_POR_SEGMENTO[chave] : {};
}

/** Configuração completa (palavras e etapas) do segmento, para o app inteiro usar. */
export function configDoSegmento(valor?: string | null): PastoralConfig {
  const nome = nomeDoSegmento(valor);
  const t = termosDoSegmento(nome);

  if (t.base) {
    const base = PASTORAL_CONFIGS[t.base];
    return { ...base, labels: { ...base.labels, pastoralNome: nome } };
  }

  const p = { ...TERMOS_PADRAO, ...t };
  const labels: PastoralLabels = {
    pastoralNome: nome,
    pastoralDescricao: nome,
    participante: p.participante,
    participantes: p.participantes,
    lider: p.lider,
    lideres: p.lideres,
    equipe: `Equipe de ${p.lideres.toLowerCase()}`,
    turma: p.turma,
    turmas: p.turmas,
    encontro: p.encontro,
    encontros: p.encontros,
    etapa: 'Etapa',
    etapas: 'Etapas',
    coordenador: `Coordenação · ${nome}`,
    novoParticipante: novo(p.participante, t.participanteFeminino),
    novoLider: novo(p.lider, t.liderFeminino),
  };
  return {
    type: PastoralType.CATEQUESE, // só como "tipo" interno; as palavras e etapas são as do segmento
    icon: 'Church',
    color: 'gray',
    labels,
    etapasDisponiveis: t.etapasDisponiveis || [nome],
  };
}
