/**
 * Identidade visual de um segmento (nome, área, cor e ícone), calculada pelo nome.
 *
 * Não existe código fixo por segmento: a área vem de GRUPOS_SEGMENTOS (Escola Pastoral),
 * o ícone vem da área e a cor vem da posição do segmento na lista. Um segmento novo,
 * que ainda não está na lista, recebe área "Outros", ícone padrão e uma cor estável
 * calculada a partir do próprio nome.
 */
import { BookOpen, Users, Music, Heart, Megaphone, HandHeart, Landmark, Church, type LucideIcon } from 'lucide-react';
import { GRUPOS_SEGMENTOS, SEGMENTOS_ESCOLA } from './escola';
import { chaveNome } from './frequencia';

export interface CorSegmento {
  faixa: string;   // fundo claro da faixa de identificação
  borda: string;
  texto: string;   // texto forte sobre a faixa
  icone: string;   // quadrado do ícone
  ponto: string;   // bolinha usada em listas e no menu
}

export interface IdentidadeSegmento {
  nome: string;
  area: string;
  cor: CorSegmento;
  Icone: LucideIcon;
}

// Classes escritas por extenso para o Tailwind gerar cada uma.
const PALETA: CorSegmento[] = [
  { faixa: 'bg-church-50', borda: 'border-church-200', texto: 'text-church-900', icone: 'bg-church-700 text-white', ponto: 'bg-church-600' },
  { faixa: 'bg-violet-50', borda: 'border-violet-200', texto: 'text-violet-900', icone: 'bg-violet-600 text-white', ponto: 'bg-violet-500' },
  { faixa: 'bg-cyan-50', borda: 'border-cyan-200', texto: 'text-cyan-900', icone: 'bg-cyan-700 text-white', ponto: 'bg-cyan-600' },
  { faixa: 'bg-amber-50', borda: 'border-amber-200', texto: 'text-amber-900', icone: 'bg-amber-600 text-white', ponto: 'bg-amber-500' },
  { faixa: 'bg-rose-50', borda: 'border-rose-200', texto: 'text-rose-900', icone: 'bg-rose-600 text-white', ponto: 'bg-rose-500' },
  { faixa: 'bg-sky-50', borda: 'border-sky-200', texto: 'text-sky-900', icone: 'bg-sky-600 text-white', ponto: 'bg-sky-500' },
  { faixa: 'bg-teal-50', borda: 'border-teal-200', texto: 'text-teal-900', icone: 'bg-teal-600 text-white', ponto: 'bg-teal-500' },
  { faixa: 'bg-orange-50', borda: 'border-orange-200', texto: 'text-orange-900', icone: 'bg-orange-600 text-white', ponto: 'bg-orange-500' },
  { faixa: 'bg-indigo-50', borda: 'border-indigo-200', texto: 'text-indigo-900', icone: 'bg-indigo-600 text-white', ponto: 'bg-indigo-500' },
  { faixa: 'bg-fuchsia-50', borda: 'border-fuchsia-200', texto: 'text-fuchsia-900', icone: 'bg-fuchsia-600 text-white', ponto: 'bg-fuchsia-500' },
  { faixa: 'bg-lime-50', borda: 'border-lime-200', texto: 'text-lime-900', icone: 'bg-lime-700 text-white', ponto: 'bg-lime-600' },
  { faixa: 'bg-emerald-50', borda: 'border-emerald-200', texto: 'text-emerald-900', icone: 'bg-emerald-600 text-white', ponto: 'bg-emerald-500' },
];

/** Um ícone por área da paróquia (não por segmento). */
const ICONE_DA_AREA: Record<string, LucideIcon> = {
  'Iniciação cristã': BookOpen,
  'Juventude': Users,
  'Liturgia': Music,
  'Família': Heart,
  'Evangelização': Megaphone,
  'Caridade e cuidado': HandHeart,
  'Gestão': Landmark,
};

/** Compara nomes sem acento, maiúsculas, "_" nem conectivos: "grupo_jovens" = "Grupo de Jovens". */
const CONECTIVOS = /\b(de|da|do|das|dos|e)\b/g;
export const chaveSegmento = (nome: string) =>
  chaveNome((nome || '').replace(/[_-]+/g, ' ')).replace(CONECTIVOS, ' ').replace(/\s+/g, ' ').trim();

const hash = (s: string) => Array.from(s).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Nome do segmento como está na lista, se existir; senão o próprio texto, legível. */
export function nomeDoSegmento(valor?: string | null): string {
  const bruto = (valor || '').trim();
  if (!bruto) return 'Catequese';
  const conhecido = SEGMENTOS_ESCOLA.find(s => chaveSegmento(s) === chaveSegmento(bruto));
  if (conhecido) return conhecido;
  const legivel = bruto.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  return legivel.charAt(0).toUpperCase() + legivel.slice(1);
}

/** O nome é de um segmento da lista? Serve para reconhecer uma turma cuja etapa é um segmento (ex.: Perseverança). */
export const ehSegmentoConhecido = (valor?: string | null) =>
  !!valor && SEGMENTOS_ESCOLA.some(s => chaveSegmento(s) === chaveSegmento(valor));

export function identidadeDoSegmento(valor?: string | null): IdentidadeSegmento {
  const nome = nomeDoSegmento(valor);
  const indice = SEGMENTOS_ESCOLA.indexOf(nome);
  const grupo = GRUPOS_SEGMENTOS.find(g => g.segmentos.includes(nome));
  const area = grupo?.area || 'Outros';
  const cor = PALETA[(indice >= 0 ? indice : hash(chaveSegmento(nome))) % PALETA.length];
  return { nome, area, cor, Icone: ICONE_DA_AREA[area] || Church };
}
