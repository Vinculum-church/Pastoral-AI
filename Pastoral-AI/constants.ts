import { Catequizando, Catequista, Comunidade, Diocese, Encontro, EtapaCatequese, Familia, LiturgicalColor, Paroquia, Presenca, Turma, UserRole, User, MaterialApoio, Aviso, AvisoPriority, PastoralType, PastoralConfig } from './types';

// --- PASTORAL CONFIGURATIONS ---
export const PASTORAL_CONFIGS: Record<PastoralType, PastoralConfig> = {
  [PastoralType.CATEQUESE]: {
    type: PastoralType.CATEQUESE,
    icon: 'BookOpen',
    color: 'blue',
    labels: {
      pastoralNome: 'Catequese',
      pastoralDescricao: 'Gestão da Catequese Paroquial',
      participante: 'Catequizando',
      participantes: 'Catequizandos',
      lider: 'Catequista',
      lideres: 'Catequistas',
      equipe: 'Equipe de Catequese',
      turma: 'Turma',
      turmas: 'Turmas',
      encontro: 'Encontro',
      encontros: 'Encontros',
      etapa: 'Etapa',
      etapas: 'Etapas',
      coordenador: 'Coordenador de Catequese',
      novoParticipante: 'Novo Catequizando',
      novoLider: 'Novo Catequista',
    },
    etapasDisponiveis: ['Pré-Eucaristia', 'Eucaristia I', 'Eucaristia II', 'Perseverança', 'Crisma', 'Catecumenato Adultos'],
  },
  [PastoralType.FIEL]: {
    type: PastoralType.FIEL,
    icon: 'Heart',
    color: 'purple',
    labels: {
      pastoralNome: 'Fiel',
      pastoralDescricao: 'Portal do Fiel - Acesso sem cadastro',
      participante: 'Fiel',
      participantes: 'Fiéis',
      lider: '-',
      lideres: '-',
      equipe: '-',
      turma: '-',
      turmas: '-',
      encontro: '-',
      encontros: '-',
      etapa: '-',
      etapas: '-',
      coordenador: '-',
      novoParticipante: '-',
      novoLider: '-',
    },
    etapasDisponiveis: [],
  },
  [PastoralType.PASTORAL_CRISTA]: {
    type: PastoralType.PASTORAL_CRISTA,
    icon: 'Church',
    color: 'amber',
    labels: {
      pastoralNome: 'Pastoral Cristã',
      pastoralDescricao: 'Gestão da Pastoral Cristã',
      participante: 'Participante',
      participantes: 'Participantes',
      lider: 'Agente Pastoral',
      lideres: 'Agentes Pastorais',
      equipe: 'Equipe Pastoral',
      turma: 'Equipe',
      turmas: 'Equipes',
      encontro: 'Reunião',
      encontros: 'Reuniões',
      etapa: 'Fase',
      etapas: 'Fases',
      coordenador: 'Coordenador Pastoral',
      novoParticipante: 'Novo Participante',
      novoLider: 'Novo Agente Pastoral',
    },
    etapasDisponiveis: ['Fase I - Querigma', 'Fase II - Discipulado', 'Fase III - Apostolado', 'Fase IV - Serviço'],
  },
};

// MOCK USERS FOR AUTHENTICATION
export const MOCK_USERS: Record<string, User> = {
  'coord@paroquia.com': {
    id: 'u1',
    name: 'Pe. Antônio / Coord. Lúcia',
    email: 'coord@paroquia.com',
    role: UserRole.COORDENADOR,
    parish_id: 'p1',
    paroquia: 'Paróquia São Francisco de Assis',
    comunidade_id: 'c1',
    comunidade: 'Comunidade São José',
    pastoral_type: PastoralType.CATEQUESE,
    avatar: 'L'
  },
  'cat@paroquia.com': {
    id: 'u2',
    name: 'Maria Silva',
    email: 'cat@paroquia.com',
    role: UserRole.LIDER,
    parish_id: 'p1',
    paroquia: 'Paróquia São Francisco de Assis',
    comunidade_id: 'c1',
    comunidade: 'Comunidade São José',
    pastoral_type: PastoralType.CATEQUESE,
    avatar: 'M'
  },
  // Logins de exemplo por segmento (só valem sem banco: prévia e desenvolvimento).
  'perseveranca@paroquia.com': {
    id: 'u3',
    name: 'Carla Mendes',
    email: 'perseveranca@paroquia.com',
    role: UserRole.LIDER,
    parish_id: 'p1',
    paroquia: 'Paróquia São Francisco de Assis',
    comunidade_id: 'c1',
    comunidade: 'Comunidade São José',
    pastoral_type: 'perseveranca' as PastoralType,
    avatar: 'C'
  },
  'jovens@paroquia.com': {
    id: 'u4',
    name: 'Rafael Costa',
    email: 'jovens@paroquia.com',
    role: UserRole.LIDER,
    parish_id: 'p1',
    paroquia: 'Paróquia São Francisco de Assis',
    comunidade_id: 'c1',
    comunidade: 'Comunidade São José',
    pastoral_type: 'grupo_jovens' as PastoralType,
    avatar: 'R'
  },
  'pastoral@paroquia.com': {
    id: 'u5',
    name: 'Ir. Teresa / Coord. Pastoral',
    email: 'pastoral@paroquia.com',
    role: UserRole.COORDENADOR,
    parish_id: 'p1',
    paroquia: 'Paróquia São Francisco de Assis',
    comunidade_id: 'c1',
    comunidade: 'Comunidade São José',
    pastoral_type: PastoralType.PASTORAL_CRISTA,
    avatar: 'T'
  }
};

// Default fallback for types (deprecated usage in login logic, but kept for safe refs)
export const CURRENT_USER = MOCK_USERS['cat@paroquia.com'];

export const MOCK_DIOCESE: Diocese = {
  id: 'd1',
  nome: 'Diocese de Santo Amaro',
  bispo: 'Dom José Negri'
};

export const MOCK_PAROQUIA: Paroquia = {
  id: 'p1',
  diocese_id: 'd1',
  nome: 'Paróquia São Francisco de Assis',
  endereco: 'Rua das Flores, 123',
  telefone: '(11) 5555-1234'
};

export const MOCK_PAROQUIAS: Paroquia[] = [MOCK_PAROQUIA];

export const MOCK_COMUNIDADES: Comunidade[] = [
  { id: 'c1', paroquia_id: 'p1', nome: 'Matriz São Francisco', padroeiro: 'São Francisco' },
  { id: 'c2', paroquia_id: 'p1', nome: 'Capela Santa Clara', padroeiro: 'Santa Clara' }
];

export const MOCK_ETAPAS: EtapaCatequese[] = [
  { id: 'e1', nome: 'Pré-Eucaristia' },
  { id: 'e2', nome: 'Eucaristia I' },
  { id: 'e3', nome: 'Eucaristia II' },
  { id: 'e4', nome: 'Perseverança' },
  { id: 'e5', nome: 'Crisma' },
  { id: 'e6', nome: 'Catecumenato Adultos' },
];

export const MOCK_TURMAS: Turma[] = [
  { id: 't1', comunidade_id: 'c1', etapa_id: 'e3', etapa_nome: 'Eucaristia II', ano: 2024, faixa_etaria: '9-10 anos', dia_encontro: 'Sábado', horario: '09:00', pastoral_type: 'catequese' },
  { id: 't2', comunidade_id: 'c1', etapa_id: 'e5', etapa_nome: 'Crisma', ano: 2024, faixa_etaria: '14-16 anos', dia_encontro: 'Domingo', horario: '17:00', pastoral_type: 'catequese' },
  { id: 't3', comunidade_id: 'c1', etapa_id: 'e4', etapa_nome: 'Perseverança', ano: 2024, faixa_etaria: '11-13 anos', dia_encontro: 'Sábado', horario: '15:00', pastoral_type: 'perseveranca' },
  { id: 't4', comunidade_id: 'c1', etapa_id: '', etapa_nome: 'Fase I - Querigma', ano: 2024, faixa_etaria: 'Adultos', dia_encontro: 'Quarta', horario: '19:30', pastoral_type: 'pastoral_crista' },
  { id: 't5', comunidade_id: 'c1', etapa_id: '', etapa_nome: 'Grupo de Jovens', ano: 2024, faixa_etaria: '15-25 anos', dia_encontro: 'Sexta', horario: '19:30', pastoral_type: 'grupo_jovens' },
];

export const MOCK_CATEQUISTAS: Catequista[] = [
  { 
    id: 'cat1', 
    nome: 'Maria Silva', 
    email: 'cat@paroquia.com', 
    telefone: '(11) 99999-9999', 
    data_nascimento: '1980-05-15',
    comunidade_id: 'c1', 
    turma_id: 't1',
    tempo_servico_anos: 5,
    experiencia_anterior: 'Foi catequista de Crisma por 3 anos na Paróquia vizinha.',
    observacoes: 'Muito pontual e organizada. Fez curso de teologia para leigos.'
  },
  { 
    id: 'cat2', 
    nome: 'João Pedro', 
    email: 'joao@email.com', 
    telefone: '(11) 98888-8888', 
    data_nascimento: '1998-10-20',
    comunidade_id: 'c1', 
    turma_id: 't2',
    tempo_servico_anos: 2,
    experiencia_anterior: 'Participou de grupos de jovens e liturgia.',
    observacoes: 'Excelente comunicação com os adolescentes.'
  },
  { id: 'cat3', nome: 'Carla Mendes', email: 'perseveranca@paroquia.com', telefone: '(27) 99777-0001', data_nascimento: '1990-03-02', comunidade_id: 'c1', turma_id: 't3', tempo_servico_anos: 4, experiencia_anterior: '', observacoes: '' },
  { id: 'cat4', nome: 'Rafael Costa', email: 'jovens@paroquia.com', telefone: '(27) 99777-0002', data_nascimento: '1999-11-20', comunidade_id: 'c1', turma_id: 't5', tempo_servico_anos: 2, experiencia_anterior: '', observacoes: '' },
];

export const MOCK_FAMILIAS: Familia[] = [
  { 
    id: 'f1', 
    sobrenome: 'Família Souza', 
    endereco: 'Rua A, 10', 
    telefone_principal: '(11) 99999-1111', 
    observacoes: 'Pais muito presentes.',
    responsaveis: [
      { id: 'r1', nome: 'Ana Souza', parentesco: 'Mãe', telefone: '(11) 99999-1111', casado_igreja: true, sacramentos: { batismo: true, eucaristia: true, crisma: true }, observacoes: '' },
      { id: 'r2', nome: 'José Souza', parentesco: 'Pai', telefone: '(11) 99999-1112', casado_igreja: true, sacramentos: { batismo: true, eucaristia: true, crisma: false }, observacoes: '' }
    ]
  },
  { 
    id: 'f2', 
    sobrenome: 'Família Oliveira', 
    endereco: 'Rua B, 20', 
    telefone_principal: '(11) 99999-2222', 
    observacoes: 'Desejam regularizar casamento.',
    responsaveis: [
      { id: 'r3', nome: 'Carlos Oliveira', parentesco: 'Pai', telefone: '(11) 99999-2222', casado_igreja: false, sacramentos: { batismo: true, eucaristia: false, crisma: false }, observacoes: '' },
      { id: 'r4', nome: 'Marta Oliveira', parentesco: 'Mãe', telefone: '(11) 99999-2223', casado_igreja: false, sacramentos: { batismo: true, eucaristia: true, crisma: true }, observacoes: '' }
    ]
  },
  { 
    id: 'f3', 
    sobrenome: 'Família Santos', 
    endereco: 'Rua C, 30', 
    telefone_principal: '(11) 99999-3333', 
    observacoes: 'Mãe solo.',
    responsaveis: [
       { id: 'r5', nome: 'Fernanda Santos', parentesco: 'Mãe', telefone: '(11) 99999-3333', casado_igreja: false, sacramentos: { batismo: true, eucaristia: true, crisma: true }, observacoes: '' }
    ]
  },
];

// Helper to get current month date for birthday test
const today = new Date();
const currentMonth = (today.getMonth() + 1).toString().padStart(2, '0');

export const MOCK_CATEQUIZANDOS: Catequizando[] = [
  { 
    id: 'a1', turma_id: 't1', familia_id: 'f1', nome_completo: 'Lucas Souza', data_nascimento: `2014-${currentMonth}-10`, telefone: '', 
    nome_responsavel: 'Ana Souza', telefone_responsavel: '11999991111', 
    responsaveis: [
      { nome: 'Ana Souza', parentesco: 'Mãe', telefone: '11999991111' },
      { nome: 'José Souza', parentesco: 'Pai', telefone: '11999991112' }
    ],
    sacramentos: { batismo: true, eucaristia: false, crisma: false }, observacoes_pastorais: 'Muito participativo.' 
  },
  { 
    id: 'a2', turma_id: 't1', familia_id: 'f2', nome_completo: 'Beatriz Oliveira', data_nascimento: '2014-08-22', telefone: '', 
    nome_responsavel: 'Carlos Oliveira', telefone_responsavel: '11999992222', 
    responsaveis: [
      { nome: 'Carlos Oliveira', parentesco: 'Pai', telefone: '11999992222' }
    ],
    sacramentos: { batismo: false, eucaristia: false, crisma: false }, observacoes_pastorais: 'Precisa agendar batismo.' 
  },
  { 
    id: 'a3', turma_id: 't1', familia_id: 'f3', nome_completo: 'Gabriel Santos', data_nascimento: `2014-${currentMonth}-28`, telefone: '', 
    nome_responsavel: 'Fernanda Santos', telefone_responsavel: '11999993333', 
    responsaveis: [
      { nome: 'Fernanda Santos', parentesco: 'Mãe', telefone: '11999993333' }
    ],
    sacramentos: { batismo: true, eucaristia: false, crisma: false }, observacoes_pastorais: '' 
  },
  { 
    id: 'a4', turma_id: 't2', familia_id: '', nome_completo: 'Julia Costa', data_nascimento: '2008-03-30', telefone: '11999995555', 
    nome_responsavel: 'Roberto Costa', telefone_responsavel: '11999994444', 
    responsaveis: [
      { nome: 'Roberto Costa', parentesco: 'Pai', telefone: '11999994444' }
    ],
    sacramentos: { batismo: true, eucaristia: true, crisma: false }, observacoes_pastorais: 'Líder nata.' 
  },
];

// ── Dados de demonstração (só usados quando o app roda sem banco) ─────────
// Datas relativas a hoje para a tela inicial mostrar "último encontro" e "próximo".
const isoDaysFromToday = (n: number) => {
  const d = new Date(); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const lastSaturdayOffset = (() => { const wd = new Date().getDay(); return -((wd + 1) % 7 || 7); })();

const DEMO_NOMES: [string, string, string][] = [
  ['Ana Clara Ribeiro', 'Patrícia Ribeiro', 'Mãe'], ['Davi Martins', 'Rogério Martins', 'Pai'],
  ['Helena Almeida', 'Juliana Almeida', 'Mãe'], ['Miguel Ferreira', 'Sandra Ferreira', 'Avó'],
  ['Sofia Rocha', 'Marcos Rocha', 'Pai'], ['Arthur Lima', 'Cláudia Lima', 'Mãe'],
  ['Laura Gomes', 'Renata Gomes', 'Mãe'], ['Pedro Henrique Dias', 'Fábio Dias', 'Pai'],
  ['Valentina Barros', 'Simone Barros', 'Mãe'],
];
MOCK_CATEQUIZANDOS.push(...DEMO_NOMES.map(([nome, resp, par], i) => ({
  id: `d${i + 1}`, turma_id: 't1', familia_id: '', nome_completo: nome, data_nascimento: '2015-04-12', telefone: '',
  nome_responsavel: resp, telefone_responsavel: `2799870${String(1000 + i * 37)}`,
  responsaveis: [{ nome: resp, parentesco: par, telefone: `2799870${String(1000 + i * 37)}` }],
  sacramentos: { batismo: true, eucaristia: false, crisma: false }, observacoes_pastorais: '',
})));

// Alguns participantes nas turmas de exemplo dos outros segmentos.
MOCK_CATEQUIZANDOS.push(...([
  ['p1', 't3', 'Bianca Teixeira', 'Luciana Teixeira'], ['p2', 't3', 'Caio Nunes', 'Paulo Nunes'], ['p3', 't3', 'Isabela Pires', 'Andréa Pires'],
  ['p4', 't5', 'Mateus Araújo', 'Mateus Araújo'], ['p5', 't5', 'Larissa Vieira', 'Larissa Vieira'],
  ['p6', 't4', 'Rosângela Freitas', 'Rosângela Freitas'], ['p7', 't4', 'Joaquim Moura', 'Joaquim Moura'],
] as [string, string, string, string][]).map(([id, turma_id, nome, resp], i) => ({
  id, turma_id, familia_id: '', nome_completo: nome, data_nascimento: '2012-06-15', telefone: '',
  nome_responsavel: resp, telefone_responsavel: `2799871${String(2000 + i * 41)}`,
  responsaveis: [{ nome: resp, parentesco: resp === nome ? '' : 'Responsável', telefone: `2799871${String(2000 + i * 41)}` }],
  sacramentos: { batismo: true, eucaristia: true, crisma: false }, observacoes_pastorais: '',
})));

export const MOCK_ENCONTROS: Encontro[] = [
  { id: 'enc1', turma_id: 't1', data: isoDaysFromToday(lastSaturdayOffset - 14), tema: 'A Criação', cor_liturgica: LiturgicalColor.GREEN, observacoes: '', concluido: true },
  { id: 'enc2', turma_id: 't1', data: isoDaysFromToday(lastSaturdayOffset - 7), tema: 'A Aliança com Abraão', cor_liturgica: LiturgicalColor.GREEN, observacoes: '', concluido: true },
  { id: 'enc3', turma_id: 't1', data: isoDaysFromToday(lastSaturdayOffset), tema: 'Jesus, o Bom Pastor', cor_liturgica: LiturgicalColor.GREEN, observacoes: '', concluido: true },
  { id: 'enc4', turma_id: 't1', data: isoDaysFromToday(lastSaturdayOffset + 7), tema: 'A Última Ceia', cor_liturgica: LiturgicalColor.WHITE, observacoes: '', concluido: false },
  { id: 'enc5', turma_id: 't2', data: isoDaysFromToday(lastSaturdayOffset + 1), tema: 'Os Dons do Espírito Santo', cor_liturgica: LiturgicalColor.RED, observacoes: '', concluido: false },
];

// Último encontro da turma t1: 9 presentes, 2 faltas, 1 justificada.
const FALTAS_ULTIMO = new Set(['a2', 'd4']);
const JUSTIFICADA_ULTIMO = new Set(['d7']);
export const MOCK_PRESENCAS: Presenca[] = [
  { id: 'p1', encontro_id: 'enc1', catequizando_id: 'a1', status: 'P' },
  { id: 'p2', encontro_id: 'enc1', catequizando_id: 'a2', status: 'F' },
  { id: 'p3', encontro_id: 'enc1', catequizando_id: 'a3', status: 'P' },
  ...['a1', 'a2', 'a3', ...DEMO_NOMES.map((_, i) => `d${i + 1}`)].map((cid, i) => ({
    id: `pu${i}`, encontro_id: 'enc3', catequizando_id: cid,
    status: (FALTAS_ULTIMO.has(cid) ? 'F' : JUSTIFICADA_ULTIMO.has(cid) ? 'J' : 'P') as Presenca['status'],
  })),
];

export const MOCK_MATERIAIS: MaterialApoio[] = [
  { id: 'm1', titulo: 'Catecismo da Igreja Católica (Resumo)', descricao: 'Principais pontos para consulta rápida durante os encontros.', tipo: 'PDF', categoria: 'Formação', url: '#', data_adicao: '2024-01-15' },
  { id: 'm2', titulo: 'Liturgia Diária - CNBB', descricao: 'Link oficial para acesso às leituras do dia.', tipo: 'LINK', categoria: 'Liturgia', url: 'https://liturgiadiaria.cnbb.org.br/', data_adicao: '2024-02-01' },
  { id: 'm3', titulo: 'Dinâmicas para Jovens', descricao: 'Coletânea de 10 dinâmicas de integração para turmas de Crisma.', tipo: 'PDF', categoria: 'Dinâmicas', url: '#', data_adicao: '2024-03-10' },
  { id: 'm4', titulo: 'História da Salvação (Vídeo)', descricao: 'Vídeo explicativo para crianças sobre o Antigo Testamento.', tipo: 'VIDEO', categoria: 'Formação', url: '#', data_adicao: '2024-04-05' },
  { id: 'm5', titulo: 'Ficha de Inscrição 2024', descricao: 'Modelo oficial para novos catequizandos.', tipo: 'DOC', categoria: 'Administrativo', url: '#', data_adicao: '2024-01-10' },
];

export const MOCK_AVISOS: Aviso[] = [
  { id: 'av1', titulo: 'Reunião de Pais', conteudo: 'Sábado, dia 20 às 15h no Salão Paroquial.', data_publicacao: '2024-05-10', prioridade: AvisoPriority.HIGH },
  { id: 'av2', titulo: 'Missa de Entrega', conteudo: 'Lembrar os catequizandos de trazerem suas bíblias no próximo domingo.', data_publicacao: '2024-05-12', prioridade: AvisoPriority.NORMAL }
];