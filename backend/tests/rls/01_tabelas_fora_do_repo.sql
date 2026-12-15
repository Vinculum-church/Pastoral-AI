-- Tabela que existe no Supabase mas não está no schema do repositório
-- (criada pelo painel). Formato copiado do que o app grava.
CREATE TABLE IF NOT EXISTS public.solicitacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id uuid,
  comunidade_id uuid,
  email_fiel text,
  nome_completo text,
  data_nascimento date,
  telefone text,
  responsaveis jsonb,
  sacramentos jsonb,
  observacoes text,
  status text DEFAULT 'pendente',
  created_at timestamptz DEFAULT now()
);
