-- =============================================================================
-- Fase 1 · Escola Pastoral: materiais por segmento e turma, com link do Drive
-- =============================================================================
-- Rode DEPOIS de fase0_seguranca_rls.sql (usa as funções criadas lá).
--
-- O que muda em "materiais":
--   area      'biblioteca' (como era) ou 'escola' (aba Escola Pastoral)
--   segmento  nome do segmento (Catequese, Perseverança, Grupo de Jovens...)
--   turma_id  turma específica (opcional)
-- Material da Escola só aceita link https do Google Drive ou Google Docs.
--
-- Quem cadastra, edita e apaga:
--   admin (nível paroquial)  material da paróquia inteira (sem comunidade)
--   coordenador              material da própria comunidade, e de turma dela
--   líder / catequista       só lê
-- =============================================================================

BEGIN;

ALTER TABLE materiais ADD COLUMN IF NOT EXISTS area text NOT NULL DEFAULT 'biblioteca';
ALTER TABLE materiais ADD COLUMN IF NOT EXISTS segmento text;
ALTER TABLE materiais ADD COLUMN IF NOT EXISTS turma_id uuid REFERENCES turmas(id) ON DELETE SET NULL;
ALTER TABLE materiais ADD COLUMN IF NOT EXISTS criado_por uuid REFERENCES profiles(id) ON DELETE SET NULL DEFAULT auth.uid();

ALTER TABLE materiais DROP CONSTRAINT IF EXISTS chk_materiais_area;
ALTER TABLE materiais ADD CONSTRAINT chk_materiais_area CHECK (area IN ('biblioteca', 'escola'));

ALTER TABLE materiais DROP CONSTRAINT IF EXISTS chk_materiais_escola_drive;
ALTER TABLE materiais ADD CONSTRAINT chk_materiais_escola_drive CHECK (
  area <> 'escola'
  OR (url ~ '^https://(drive|docs)\.google\.com/' AND segmento IS NOT NULL AND length(trim(segmento)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_materiais_area_segmento ON materiais(area, segmento);

-- Escrita: material paroquial (sem comunidade) só pelo admin; o da comunidade,
-- pelo coordenador dela; turma, se informada, tem de ser da mesma comunidade.
CREATE OR REPLACE FUNCTION public.fn_pode_escrever_material(pid uuid, cid uuid, tid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.fn_sou_admin()
      OR (
        public.fn_meu_papel() = 'coordenador'
        AND pid = public.fn_minha_paroquia()
        AND cid IS NOT NULL AND cid = public.fn_minha_comunidade()
        AND (tid IS NULL OR EXISTS (SELECT 1 FROM public.turmas t WHERE t.id = tid AND t.comunidade_id = cid))
      );
$$;
REVOKE ALL ON FUNCTION public.fn_pode_escrever_material(uuid, uuid, uuid) FROM anon;

DROP POLICY IF EXISTS materiais_insert ON materiais;
DROP POLICY IF EXISTS materiais_update ON materiais;
DROP POLICY IF EXISTS materiais_delete ON materiais;

CREATE POLICY materiais_insert ON materiais FOR INSERT TO authenticated
  WITH CHECK (public.fn_pode_escrever_material(paroquia_id, comunidade_id, turma_id));
CREATE POLICY materiais_update ON materiais FOR UPDATE TO authenticated
  USING (public.fn_pode_escrever_material(paroquia_id, comunidade_id, turma_id))
  WITH CHECK (public.fn_pode_escrever_material(paroquia_id, comunidade_id, turma_id));
CREATE POLICY materiais_delete ON materiais FOR DELETE TO authenticated
  USING (public.fn_pode_escrever_material(paroquia_id, comunidade_id, turma_id));

-- Leitura continua a da fase 0: a própria comunidade e o que é da paróquia inteira.

COMMIT;
