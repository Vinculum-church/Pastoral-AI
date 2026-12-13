-- =============================================================================
-- Fase 0 · Fotos privadas
-- =============================================================================
-- Antes: bucket "fotos" público; qualquer pessoa com o endereço via a foto
-- (inclusive de catequizandos menores) e qualquer usuário logado apagava
-- foto de qualquer paróquia.
-- Agora: bucket privado. Só usuário logado da mesma paróquia (pasta = id da
-- paróquia) lê, envia, troca ou apaga. O app mostra as fotos com link
-- temporário de 1 hora (componente FotoImg).
--
-- Rode DEPOIS de fase0_seguranca_rls.sql (usa as funções criadas lá).
-- Publique o app novo ANTES ou JUNTO desta migração: o app antigo mostra a
-- foto pelo endereço público, que deixa de funcionar.
-- =============================================================================

BEGIN;

UPDATE storage.buckets SET public = false WHERE id = 'fotos';

DROP POLICY IF EXISTS "fotos_read" ON storage.objects;
DROP POLICY IF EXISTS "fotos_insert" ON storage.objects;
DROP POLICY IF EXISTS "fotos_update" ON storage.objects;
DROP POLICY IF EXISTS "fotos_delete" ON storage.objects;

-- Pasta permitida: a da paróquia do usuário. Perfis sem paróquia (admin)
-- usam a pasta "perfil" e o admin enxerga tudo.
CREATE OR REPLACE FUNCTION public.fn_pasta_foto_permitida(nome text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.fn_sou_admin()
      OR (storage.foldername(nome))[1] = public.fn_minha_paroquia()::text;
$$;
REVOKE ALL ON FUNCTION public.fn_pasta_foto_permitida(text) FROM anon;

CREATE POLICY fotos_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'fotos' AND public.fn_pasta_foto_permitida(name));
CREATE POLICY fotos_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'fotos' AND public.fn_pasta_foto_permitida(name));
CREATE POLICY fotos_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'fotos' AND public.fn_pasta_foto_permitida(name))
  WITH CHECK (bucket_id = 'fotos' AND public.fn_pasta_foto_permitida(name));
CREATE POLICY fotos_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'fotos' AND public.fn_pasta_foto_permitida(name));

COMMIT;
