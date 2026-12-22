-- =============================================================================
-- Fase 0 · Segurança do banco (RLS)
-- =============================================================================
-- O que esta migração corrige:
--   1. Usuário logado lia, editava e apagava dados de TODAS as paróquias
--      (políticas USING (true) em participantes, líderes, turmas, encontros,
--      presenças, materiais, avisos e famílias).
--   2. Usuário podia trocar o próprio papel para 'admin' (UPDATE em profiles
--      sem trava de coluna) ou criar o próprio perfil já como admin.
--
-- Regra nova: cada pessoa só enxerga e altera dados da SUA comunidade.
-- Administrador continua vendo tudo. O fiel (sem login) só consegue ENVIAR
-- solicitação de matrícula; não lê nada direto do banco.
--
-- COMO RODAR
--   1. Faça um backup antes (Supabase > Database > Backups).
--   2. Rode primeiro num projeto de teste, se houver.
--   3. Cole este arquivo no SQL Editor e clique em Run. Ele roda numa
--      transação: se algo falhar, nada é aplicado.
--   4. Rode o teste do final do arquivo (bloco "TESTE").
--
-- ATENÇÃO: o passo 2 apaga TODAS as políticas existentes nas tabelas abaixo,
-- inclusive as que foram criadas direto no painel e não estão no repositório.
-- Isso é proposital: uma única política permissiva esquecida reabriria o
-- vazamento, porque o Postgres soma (OR) as políticas permissivas.
-- =============================================================================

BEGIN;

-- ─── 1. Funções auxiliares ──────────────────────────────────────────────────
-- SECURITY DEFINER: leem profiles sem passar pela RLS (evita recursão).

CREATE OR REPLACE FUNCTION public.fn_meu_papel()
RETURNS user_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.fn_minha_paroquia()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT paroquia_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.fn_minha_comunidade()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT comunidade_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.fn_sou_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid()), false);
$$;

CREATE OR REPLACE FUNCTION public.fn_sou_coordenador()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT role IN ('coordenador', 'admin') FROM public.profiles WHERE id = auth.uid()), false);
$$;

-- Acesso a uma comunidade: admin, ou a comunidade é a do usuário.
CREATE OR REPLACE FUNCTION public.fn_acessa_comunidade(cid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.fn_sou_admin()
      OR (cid IS NOT NULL AND cid = public.fn_minha_comunidade());
$$;

-- Acesso a uma turma: pela comunidade da turma.
CREATE OR REPLACE FUNCTION public.fn_acessa_turma(tid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.fn_sou_admin()
      OR EXISTS (
        SELECT 1 FROM public.turmas t
        WHERE t.id = tid AND t.comunidade_id = public.fn_minha_comunidade()
      );
$$;

-- Usada pelo formulário público de matrícula: confere se a comunidade existe
-- e pertence à paróquia informada, sem abrir a tabela ao anônimo.
CREATE OR REPLACE FUNCTION public.fn_comunidade_da_paroquia(cid uuid, pid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.comunidades c WHERE c.id = cid AND c.paroquia_id = pid);
$$;

-- Ninguém fora do banco chama essas funções diretamente como API anônima.
REVOKE ALL ON FUNCTION public.fn_meu_papel(), public.fn_minha_paroquia(),
  public.fn_minha_comunidade(), public.fn_sou_admin(), public.fn_sou_coordenador(),
  public.fn_acessa_comunidade(uuid), public.fn_acessa_turma(uuid) FROM anon;

-- ─── 2. Remove todas as políticas antigas destas tabelas ───────────────────

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('paroquias', 'comunidades', 'profiles', 'turmas', 'participantes',
                        'lideres', 'encontros', 'presencas', 'materiais', 'avisos',
                        'familias', 'solicitacoes')
  LOOP
    RAISE NOTICE 'Removendo política "%" de %', pol.policyname, pol.tablename;
    EXECUTE format('DROP POLICY %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- ─── 3. Paróquias e comunidades ─────────────────────────────────────────────
-- A lista pública (tela do fiel) vem da função /api/public/paroquias-comunidades,
-- que usa a chave de serviço e devolve só id e nome. Por isso aqui só logado.

ALTER TABLE paroquias ENABLE ROW LEVEL SECURITY;
CREATE POLICY paroquias_select ON paroquias FOR SELECT TO authenticated
  USING (public.fn_sou_admin() OR id = public.fn_minha_paroquia());
CREATE POLICY paroquias_insert_admin ON paroquias FOR INSERT TO authenticated
  WITH CHECK (public.fn_sou_admin());
CREATE POLICY paroquias_update_admin ON paroquias FOR UPDATE TO authenticated
  USING (public.fn_sou_admin()) WITH CHECK (public.fn_sou_admin());

ALTER TABLE comunidades ENABLE ROW LEVEL SECURITY;
CREATE POLICY comunidades_select ON comunidades FOR SELECT TO authenticated
  USING (public.fn_sou_admin() OR paroquia_id = public.fn_minha_paroquia());
CREATE POLICY comunidades_insert_admin ON comunidades FOR INSERT TO authenticated
  WITH CHECK (public.fn_sou_admin());
CREATE POLICY comunidades_update_admin ON comunidades FOR UPDATE TO authenticated
  USING (public.fn_sou_admin()) WITH CHECK (public.fn_sou_admin());

-- ─── 4. Perfis ──────────────────────────────────────────────────────────────
-- Cada um lê e edita o próprio perfil. Criação de perfil só pelo servidor
-- (funções /api com a chave de serviço). Papel, paróquia, comunidade,
-- pastoral e e-mail ficam travados pelo gatilho abaixo.

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_select_proprio ON profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.fn_sou_admin());
CREATE POLICY profiles_update_proprio ON profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());
-- Sem política de INSERT para usuários: antes, qualquer um podia criar o
-- próprio perfil já com role = 'admin'.

CREATE OR REPLACE FUNCTION public.fn_trava_campos_perfil()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- auth.uid() é nulo para a chave de serviço e para o SQL Editor: liberado.
  IF auth.uid() IS NULL OR public.fn_sou_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.paroquia_id IS DISTINCT FROM OLD.paroquia_id
     OR NEW.comunidade_id IS DISTINCT FROM OLD.comunidade_id
     OR NEW.pastoral_type IS DISTINCT FROM OLD.pastoral_type
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Papel, paróquia, comunidade, pastoral e e-mail só podem ser alterados pela administração.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_trava_campos_perfil ON profiles;
CREATE TRIGGER trg_trava_campos_perfil
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.fn_trava_campos_perfil();

-- ─── 5. Turmas ──────────────────────────────────────────────────────────────

ALTER TABLE turmas ENABLE ROW LEVEL SECURITY;
CREATE POLICY turmas_select ON turmas FOR SELECT TO authenticated
  USING (public.fn_acessa_comunidade(comunidade_id));
CREATE POLICY turmas_insert ON turmas FOR INSERT TO authenticated
  WITH CHECK (public.fn_acessa_comunidade(comunidade_id)
              AND (paroquia_id IS NULL OR public.fn_sou_admin() OR paroquia_id = public.fn_minha_paroquia()));
CREATE POLICY turmas_update ON turmas FOR UPDATE TO authenticated
  USING (public.fn_acessa_comunidade(comunidade_id))
  WITH CHECK (public.fn_acessa_comunidade(comunidade_id));
CREATE POLICY turmas_delete ON turmas FOR DELETE TO authenticated
  USING (public.fn_sou_coordenador() AND public.fn_acessa_comunidade(comunidade_id));

-- ─── 6. Participantes (catequizandos, jovens — inclui menores) ─────────────

ALTER TABLE participantes ENABLE ROW LEVEL SECURITY;
CREATE POLICY participantes_select ON participantes FOR SELECT TO authenticated
  USING (
    public.fn_sou_admin()
    OR (turma_id IS NOT NULL AND public.fn_acessa_turma(turma_id))
    OR (turma_id IS NULL AND public.fn_sou_coordenador() AND paroquia_id = public.fn_minha_paroquia())
  );
CREATE POLICY participantes_insert ON participantes FOR INSERT TO authenticated
  WITH CHECK (
    public.fn_sou_admin()
    OR (paroquia_id = public.fn_minha_paroquia()
        AND (turma_id IS NULL OR public.fn_acessa_turma(turma_id)))
  );
CREATE POLICY participantes_update ON participantes FOR UPDATE TO authenticated
  USING (
    public.fn_sou_admin()
    OR (turma_id IS NOT NULL AND public.fn_acessa_turma(turma_id))
    OR (turma_id IS NULL AND public.fn_sou_coordenador() AND paroquia_id = public.fn_minha_paroquia())
  )
  WITH CHECK (
    public.fn_sou_admin()
    OR (paroquia_id = public.fn_minha_paroquia()
        AND (turma_id IS NULL OR public.fn_acessa_turma(turma_id)))
  );
CREATE POLICY participantes_delete ON participantes FOR DELETE TO authenticated
  USING (
    public.fn_sou_coordenador()
    AND (public.fn_sou_admin() OR (turma_id IS NOT NULL AND public.fn_acessa_turma(turma_id)))
  );

-- ─── 7. Líderes / catequistas ───────────────────────────────────────────────

ALTER TABLE lideres ENABLE ROW LEVEL SECURITY;
CREATE POLICY lideres_select ON lideres FOR SELECT TO authenticated
  USING (
    public.fn_sou_admin()
    OR public.fn_acessa_comunidade(comunidade_id)
    OR (turma_id IS NOT NULL AND public.fn_acessa_turma(turma_id))
  );
CREATE POLICY lideres_insert ON lideres FOR INSERT TO authenticated
  WITH CHECK (
    public.fn_sou_coordenador()
    AND (public.fn_sou_admin()
         OR (paroquia_id = public.fn_minha_paroquia()
             AND (public.fn_acessa_comunidade(comunidade_id)
                  OR (turma_id IS NOT NULL AND public.fn_acessa_turma(turma_id)))))
  );
CREATE POLICY lideres_update ON lideres FOR UPDATE TO authenticated
  USING (
    public.fn_sou_coordenador()
    AND (public.fn_acessa_comunidade(comunidade_id)
         OR (turma_id IS NOT NULL AND public.fn_acessa_turma(turma_id)))
  )
  WITH CHECK (
    public.fn_sou_admin() OR paroquia_id = public.fn_minha_paroquia()
  );
CREATE POLICY lideres_delete ON lideres FOR DELETE TO authenticated
  USING (
    public.fn_sou_coordenador()
    AND (public.fn_acessa_comunidade(comunidade_id)
         OR (turma_id IS NOT NULL AND public.fn_acessa_turma(turma_id)))
  );

-- ─── 8. Encontros e presenças ───────────────────────────────────────────────

ALTER TABLE encontros ENABLE ROW LEVEL SECURITY;
CREATE POLICY encontros_select ON encontros FOR SELECT TO authenticated
  USING (public.fn_acessa_turma(turma_id));
CREATE POLICY encontros_insert ON encontros FOR INSERT TO authenticated
  WITH CHECK (public.fn_acessa_turma(turma_id));
CREATE POLICY encontros_update ON encontros FOR UPDATE TO authenticated
  USING (public.fn_acessa_turma(turma_id)) WITH CHECK (public.fn_acessa_turma(turma_id));
CREATE POLICY encontros_delete ON encontros FOR DELETE TO authenticated
  USING (public.fn_sou_coordenador() AND public.fn_acessa_turma(turma_id));

ALTER TABLE presencas ENABLE ROW LEVEL SECURITY;
CREATE POLICY presencas_select ON presencas FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM encontros e WHERE e.id = encontro_id AND public.fn_acessa_turma(e.turma_id)));
CREATE POLICY presencas_insert ON presencas FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM encontros e WHERE e.id = encontro_id AND public.fn_acessa_turma(e.turma_id)));
CREATE POLICY presencas_update ON presencas FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM encontros e WHERE e.id = encontro_id AND public.fn_acessa_turma(e.turma_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM encontros e WHERE e.id = encontro_id AND public.fn_acessa_turma(e.turma_id)));

-- ─── 9. Materiais e avisos ──────────────────────────────────────────────────
-- Sem comunidade = conteúdo da paróquia inteira (todos da paróquia leem).
-- Só coordenador publica, edita ou apaga.

ALTER TABLE materiais ENABLE ROW LEVEL SECURITY;
CREATE POLICY materiais_select ON materiais FOR SELECT TO authenticated
  USING (
    public.fn_sou_admin()
    OR public.fn_acessa_comunidade(comunidade_id)
    OR (comunidade_id IS NULL AND paroquia_id = public.fn_minha_paroquia())
  );
CREATE POLICY materiais_insert ON materiais FOR INSERT TO authenticated
  WITH CHECK (
    public.fn_sou_coordenador()
    AND (public.fn_sou_admin()
         OR (paroquia_id = public.fn_minha_paroquia()
             AND (comunidade_id IS NULL OR public.fn_acessa_comunidade(comunidade_id))))
  );
CREATE POLICY materiais_update ON materiais FOR UPDATE TO authenticated
  USING (public.fn_sou_coordenador() AND (public.fn_sou_admin() OR public.fn_acessa_comunidade(comunidade_id)))
  WITH CHECK (public.fn_sou_admin() OR paroquia_id = public.fn_minha_paroquia());
CREATE POLICY materiais_delete ON materiais FOR DELETE TO authenticated
  USING (public.fn_sou_coordenador() AND (public.fn_sou_admin() OR public.fn_acessa_comunidade(comunidade_id)));

ALTER TABLE avisos ENABLE ROW LEVEL SECURITY;
CREATE POLICY avisos_select ON avisos FOR SELECT TO authenticated
  USING (
    public.fn_sou_admin()
    OR public.fn_acessa_comunidade(comunidade_id)
    OR (comunidade_id IS NULL AND paroquia_id = public.fn_minha_paroquia())
  );
CREATE POLICY avisos_insert ON avisos FOR INSERT TO authenticated
  WITH CHECK (
    public.fn_sou_coordenador()
    AND (public.fn_sou_admin()
         OR (paroquia_id = public.fn_minha_paroquia()
             AND (comunidade_id IS NULL OR public.fn_acessa_comunidade(comunidade_id))))
  );
CREATE POLICY avisos_update ON avisos FOR UPDATE TO authenticated
  USING (public.fn_sou_coordenador() AND (public.fn_sou_admin() OR public.fn_acessa_comunidade(comunidade_id)))
  WITH CHECK (public.fn_sou_admin() OR paroquia_id = public.fn_minha_paroquia());
CREATE POLICY avisos_delete ON avisos FOR DELETE TO authenticated
  USING (public.fn_sou_coordenador() AND (public.fn_sou_admin() OR public.fn_acessa_comunidade(comunidade_id)));

-- ─── 10. Famílias ───────────────────────────────────────────────────────────

ALTER TABLE familias ENABLE ROW LEVEL SECURITY;
CREATE POLICY familias_select ON familias FOR SELECT TO authenticated
  USING (public.fn_sou_admin() OR (public.fn_sou_coordenador() AND paroquia_id = public.fn_minha_paroquia()));
CREATE POLICY familias_insert ON familias FOR INSERT TO authenticated
  WITH CHECK (public.fn_sou_admin() OR (public.fn_sou_coordenador() AND paroquia_id = public.fn_minha_paroquia()));

-- ─── 11. Solicitações de matrícula (enviadas pelo fiel, sem login) ─────────
-- A tabela não está no schema do repositório; só aplica se existir.

DO $$
BEGIN
  IF to_regclass('public.solicitacoes') IS NULL THEN
    RAISE NOTICE 'Tabela solicitacoes não existe: etapa ignorada.';
    RETURN;
  END IF;

  EXECUTE 'ALTER TABLE public.solicitacoes ENABLE ROW LEVEL SECURITY';

  -- Fiel (anônimo) só ENVIA, sempre como pendente, para uma comunidade que existe.
  EXECUTE $p$
    CREATE POLICY solicitacoes_insert_publico ON public.solicitacoes
      FOR INSERT TO anon, authenticated
      WITH CHECK (
        COALESCE(status, 'pendente') = 'pendente'
        AND public.fn_comunidade_da_paroquia(comunidade_id, paroquia_id)
      )
  $p$;

  -- Só o coordenador da comunidade (ou admin) lê e decide.
  EXECUTE $p$
    CREATE POLICY solicitacoes_select_coordenacao ON public.solicitacoes
      FOR SELECT TO authenticated
      USING (public.fn_sou_coordenador() AND public.fn_acessa_comunidade(comunidade_id))
  $p$;
  EXECUTE $p$
    CREATE POLICY solicitacoes_update_coordenacao ON public.solicitacoes
      FOR UPDATE TO authenticated
      USING (public.fn_sou_coordenador() AND public.fn_acessa_comunidade(comunidade_id))
      WITH CHECK (public.fn_sou_coordenador() AND public.fn_acessa_comunidade(comunidade_id))
  $p$;
END $$;

COMMIT;

-- =============================================================================
-- TESTE (rode depois, numa aba separada do SQL Editor)
-- =============================================================================
-- Troque os dois UUIDs por usuários reais de paróquias (ou comunidades)
-- diferentes. Cada SELECT deve devolver SÓ dados da comunidade daquele
-- usuário. Se aparecer linha de outra comunidade, NÃO publique o app.
--
-- BEGIN;
--   SET LOCAL ROLE authenticated;
--   SELECT set_config('request.jwt.claims', '{"sub":"UUID_USUARIO_A","role":"authenticated"}', true);
--   SELECT 'turmas' AS tabela, comunidade_id, count(*) FROM turmas GROUP BY 2
--   UNION ALL
--   SELECT 'participantes', t.comunidade_id, count(*) FROM participantes p
--     LEFT JOIN turmas t ON t.id = p.turma_id GROUP BY 2;
--   -- Tentativa de virar admin: deve dar erro "só podem ser alterados pela administração".
--   UPDATE profiles SET role = 'admin' WHERE id = 'UUID_USUARIO_A';
-- ROLLBACK;
--
-- Repita com UUID_USUARIO_B.
-- =============================================================================
