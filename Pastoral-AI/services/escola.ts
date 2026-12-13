/** Escola Pastoral: materiais de formação por segmento e turma, guardados no Google Drive. */

export interface MaterialEscola {
  id: string;
  titulo: string;
  descricao: string;
  segmento: string;
  turma_id: string | null;
  comunidade_id: string | null; // null = material da paróquia inteira
  url: string;
  created_at: string;
}

/**
 * Segmentos da Escola Pastoral, agrupados por área da paróquia.
 * Catequese, Perseverança, Grupo de Jovens e Pastoral Cristã correspondem ao enum pastoral_type do banco;
 * os demais existem só para organizar materiais. Crisma e Catecumenato de Adultos continuam como etapas
 * (turmas) da Catequese. Outros nomes podem ser digitados no cadastro ("Outro segmento").
 */
export const GRUPOS_SEGMENTOS: { area: string; segmentos: string[] }[] = [
  { area: 'Iniciação cristã', segmentos: ['Catequese', 'Perseverança', 'Pastoral do Batismo'] },
  { area: 'Juventude', segmentos: ['Grupo de Jovens', 'Coroinhas e Acólitos'] },
  { area: 'Liturgia', segmentos: ['Liturgia', 'Ministério de Música', 'Ministros Extraordinários da Comunhão', 'Leitores e Comentaristas'] },
  { area: 'Família', segmentos: ['Pastoral Familiar', 'Preparação para o Matrimônio'] },
  { area: 'Evangelização', segmentos: ['Pastoral Cristã', 'Grupos de Oração', 'Pastoral da Acolhida', 'Pastoral da Comunicação'] },
  { area: 'Caridade e cuidado', segmentos: ['Pastoral da Criança', 'Pastoral da Pessoa Idosa', 'Pastoral da Saúde', 'Ação Social'] },
  { area: 'Gestão', segmentos: ['Dízimo', 'Conselho Pastoral'] },
];

export const SEGMENTOS_ESCOLA: string[] = GRUPOS_SEGMENTOS.flatMap(g => g.segmentos);

/** Só links https do Google Drive ou Google Docs/Slides/Sheets. O banco confere a mesma regra. */
export const linkDriveValido = (url: string) => /^https:\/\/(drive|docs)\.google\.com\//.test((url || '').trim());

/** Exemplos usados só quando o app roda sem banco (prévia e desenvolvimento). */
export const MATERIAIS_ESCOLA_EXEMPLO: MaterialEscola[] = [
  { id: 'ex1', titulo: 'Formação inicial de catequistas', descricao: 'Encontro paroquial de abertura do ano.', segmento: 'Catequese', turma_id: null, comunidade_id: null, url: 'https://drive.google.com/drive/folders/EXEMPLO-formacao', created_at: '2026-12-10T12:00:00Z' },
  { id: 'ex2', titulo: 'Slides dos encontros: Eucaristia II', descricao: 'Um arquivo por encontro do ano.', segmento: 'Catequese', turma_id: 't1', comunidade_id: 'c1', url: 'https://docs.google.com/presentation/d/EXEMPLO-eucaristia', created_at: '2026-12-09T12:00:00Z' },
  { id: 'ex3', titulo: 'Slides dos encontros: Perseverança', descricao: '', segmento: 'Perseverança', turma_id: null, comunidade_id: 'c1', url: 'https://drive.google.com/drive/folders/EXEMPLO-perseveranca', created_at: '2026-12-08T12:00:00Z' },
  { id: 'ex4', titulo: 'Roteiro de reunião do grupo', descricao: 'Modelo para os coordenadores de grupo.', segmento: 'Grupo de Jovens', turma_id: null, comunidade_id: null, url: 'https://docs.google.com/document/d/EXEMPLO-jovens', created_at: '2026-12-07T12:00:00Z' },
  { id: 'ex5', titulo: 'Formação de liturgia: o ano litúrgico', descricao: 'Para equipes de celebração.', segmento: 'Liturgia', turma_id: null, comunidade_id: null, url: 'https://docs.google.com/presentation/d/EXEMPLO-liturgia', created_at: '2026-12-06T12:00:00Z' },
  { id: 'ex6', titulo: 'Acolhida do dizimista', descricao: '', segmento: 'Dízimo', turma_id: null, comunidade_id: 'c1', url: 'https://docs.google.com/presentation/d/EXEMPLO-dizimo', created_at: '2026-12-05T12:00:00Z' },
];
