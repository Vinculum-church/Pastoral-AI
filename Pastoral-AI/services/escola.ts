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
 * Segmentos que o código já conhece (enum pastoral_type do banco).
 * Outros segmentos podem ser digitados no cadastro ("Outro segmento").
 */
export const SEGMENTOS_ESCOLA = ['Catequese', 'Perseverança', 'Grupo de Jovens', 'Pastoral Cristã'];

/** Só links https do Google Drive ou Google Docs/Slides/Sheets. O banco confere a mesma regra. */
export const linkDriveValido = (url: string) => /^https:\/\/(drive|docs)\.google\.com\//.test((url || '').trim());

/** Exemplos usados só quando o app roda sem banco (prévia e desenvolvimento). */
export const MATERIAIS_ESCOLA_EXEMPLO: MaterialEscola[] = [
  { id: 'ex1', titulo: 'Formação inicial de catequistas', descricao: 'Encontro paroquial de abertura do ano.', segmento: 'Catequese', turma_id: null, comunidade_id: null, url: 'https://drive.google.com/drive/folders/EXEMPLO-formacao', created_at: '2026-12-10T12:00:00Z' },
  { id: 'ex2', titulo: 'Slides dos encontros: Eucaristia II', descricao: 'Um arquivo por encontro do ano.', segmento: 'Catequese', turma_id: 't1', comunidade_id: 'c1', url: 'https://docs.google.com/presentation/d/EXEMPLO-eucaristia', created_at: '2026-12-09T12:00:00Z' },
  { id: 'ex3', titulo: 'Slides dos encontros: Perseverança', descricao: '', segmento: 'Perseverança', turma_id: null, comunidade_id: 'c1', url: 'https://drive.google.com/drive/folders/EXEMPLO-perseveranca', created_at: '2026-12-08T12:00:00Z' },
  { id: 'ex4', titulo: 'Roteiro de reunião do grupo', descricao: 'Modelo para os coordenadores de grupo.', segmento: 'Grupo de Jovens', turma_id: null, comunidade_id: null, url: 'https://docs.google.com/document/d/EXEMPLO-jovens', created_at: '2026-12-07T12:00:00Z' },
];
