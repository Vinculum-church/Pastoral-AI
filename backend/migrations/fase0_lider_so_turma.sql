-- =============================================================================
-- Fase 0 · Líder acessa só a(s) própria(s) turma(s)
--
-- Sem este arquivo, o líder lê os participantes, encontros e presenças da
-- comunidade inteira (a tela já mostra só a turma dele). Com ele, o banco
-- também fecha: o líder só alcança as turmas em que está cadastrado na tabela
-- lideres (mesmo e-mail do perfil). Coordenação e admin não mudam.
--
-- Rode por ÚLTIMO, depois de fase0_seguranca_rls.sql (que define a versão
-- aberta desta função). Se rodar fase0_seguranca_rls.sql de novo, rode este
-- de novo depois. Pode rodar mais de uma vez sem erro.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.fn_acessa_turma(tid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.fn_sou_admin()
      -- Coordenação: qualquer turma da própria comunidade.
      OR (public.fn_sou_coordenador() AND EXISTS (
            SELECT 1 FROM public.turmas t
            WHERE t.id = tid AND t.comunidade_id = public.fn_minha_comunidade()))
      -- Líder: só as turmas da própria comunidade em que está cadastrado.
      OR EXISTS (
            SELECT 1
            FROM public.turmas t
            JOIN public.lideres l ON l.turma_id = t.id
            JOIN public.profiles p ON p.id = auth.uid()
            WHERE t.id = tid
              AND t.comunidade_id = public.fn_minha_comunidade()
              AND lower(trim(l.email)) = lower(trim(p.email)));
$$;

REVOKE EXECUTE ON FUNCTION public.fn_acessa_turma(uuid) FROM anon;

COMMIT;
