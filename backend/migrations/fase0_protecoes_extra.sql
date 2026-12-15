-- =============================================================================
-- Fase 0 · Proteções extras
--   1. Limite diário de uso do assistente de IA por pessoa
--   2. Prova da autorização da matrícula guardada pelo banco (LGPD, art. 14)
--
-- Rode DEPOIS de fase0_seguranca_rls.sql e ANTES de publicar o app novo.
-- Pode rodar mais de uma vez sem erro.
-- =============================================================================

BEGIN;

-- ─── 1. Limite diário do assistente de IA ──────────────────────────────────
-- Só o servidor (service_role) mexe nesta tabela: sem políticas para anon/authenticated.

CREATE TABLE IF NOT EXISTS public.uso_ia (
  user_id  uuid    NOT NULL,
  dia      date    NOT NULL,
  chamadas integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, dia)
);
ALTER TABLE public.uso_ia ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.uso_ia FROM anon, authenticated;

-- Conta mais um uso de hoje (horário de Brasília) e devolve o total.
-- Devolve -1 quando o limite já foi atingido (nesse caso não conta).
CREATE OR REPLACE FUNCTION public.fn_registrar_uso_ia(uid uuid, limite integer)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  total integer;
BEGIN
  IF uid IS NULL OR limite IS NULL OR limite < 1 THEN
    RETURN -1;
  END IF;
  INSERT INTO public.uso_ia AS u (user_id, dia, chamadas)
  VALUES (uid, hoje, 1)
  ON CONFLICT (user_id, dia) DO UPDATE
    SET chamadas = u.chamadas + 1
    WHERE u.chamadas < limite
  RETURNING chamadas INTO total;
  RETURN COALESCE(total, -1);
END $$;

REVOKE ALL ON FUNCTION public.fn_registrar_uso_ia(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_registrar_uso_ia(uuid, integer) TO service_role;

-- ─── 2. Autorização da matrícula ───────────────────────────────────────────
-- O fiel marca duas autorizações no formulário. O banco recusa a matrícula sem
-- elas e grava ele mesmo a data e a hora (o navegador não consegue forjar).
-- Ao aprovar, a autorização é copiada para o cadastro do participante.

DO $$
BEGIN
  IF to_regclass('public.solicitacoes') IS NULL THEN
    RAISE NOTICE 'Tabela solicitacoes não existe: autorização da matrícula ignorada.';
    RETURN;
  END IF;

  EXECUTE 'ALTER TABLE public.solicitacoes
             ADD COLUMN IF NOT EXISTS declara_responsavel boolean,
             ADD COLUMN IF NOT EXISTS autoriza_dados      boolean,
             ADD COLUMN IF NOT EXISTS politica_versao     text,
             ADD COLUMN IF NOT EXISTS autorizado_em       timestamptz';

  EXECUTE $f$
    CREATE OR REPLACE FUNCTION public.fn_solicitacao_autorizacao()
    RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $t$
    BEGIN
      IF TG_OP = 'INSERT' THEN
        IF NEW.declara_responsavel IS NOT TRUE OR NEW.autoriza_dados IS NOT TRUE THEN
          RAISE EXCEPTION 'Matrícula sem as autorizações do responsável.' USING ERRCODE = 'check_violation';
        END IF;
        IF coalesce(trim(NEW.politica_versao), '') = '' THEN
          RAISE EXCEPTION 'Matrícula sem a versão da política de privacidade.' USING ERRCODE = 'check_violation';
        END IF;
        NEW.autorizado_em := now();
      ELSE
        -- Ninguém altera a prova depois de enviada (nem a coordenação).
        NEW.declara_responsavel := OLD.declara_responsavel;
        NEW.autoriza_dados      := OLD.autoriza_dados;
        NEW.politica_versao     := OLD.politica_versao;
        NEW.autorizado_em       := OLD.autorizado_em;
      END IF;
      RETURN NEW;
    END $t$
  $f$;

  EXECUTE 'DROP TRIGGER IF EXISTS trg_solicitacao_autorizacao ON public.solicitacoes';
  EXECUTE 'CREATE TRIGGER trg_solicitacao_autorizacao
             BEFORE INSERT OR UPDATE ON public.solicitacoes
             FOR EACH ROW EXECUTE FUNCTION public.fn_solicitacao_autorizacao()';
END $$;

ALTER TABLE participantes
  ADD COLUMN IF NOT EXISTS solicitacao_id     uuid,
  ADD COLUMN IF NOT EXISTS autorizado_em      timestamptz,
  ADD COLUMN IF NOT EXISTS politica_versao    text;

-- Copia a autorização da solicitação de origem. O que o navegador mandar nestes
-- campos é ignorado: só vale o que está gravado na solicitação da mesma paróquia.
CREATE OR REPLACE FUNCTION public.fn_participante_autorizacao()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s_em timestamptz;
  s_versao text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.solicitacao_id  := OLD.solicitacao_id;
    NEW.autorizado_em   := OLD.autorizado_em;
    NEW.politica_versao := OLD.politica_versao;
    RETURN NEW;
  END IF;

  NEW.autorizado_em := NULL;
  NEW.politica_versao := NULL;
  -- Só quem aprova matrícula (coordenação, admin ou o servidor) liga o participante à solicitação,
  -- e só a solicitação da mesma paróquia e com o mesmo nome.
  IF NEW.solicitacao_id IS NOT NULL AND to_regclass('public.solicitacoes') IS NOT NULL
     AND (auth.uid() IS NULL OR public.fn_sou_coordenador() OR public.fn_sou_admin()) THEN
    EXECUTE 'SELECT autorizado_em, politica_versao FROM public.solicitacoes
              WHERE id = $1 AND paroquia_id = $2 AND lower(trim(nome_completo)) = lower(trim($3))'
      INTO s_em, s_versao USING NEW.solicitacao_id, NEW.paroquia_id, NEW.nome_completo;
    NEW.autorizado_em := s_em;
    NEW.politica_versao := s_versao;
  END IF;
  IF NEW.autorizado_em IS NULL THEN
    NEW.solicitacao_id := NULL; -- solicitação de outra paróquia, de outra pessoa ou inexistente
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_participante_autorizacao ON participantes;
CREATE TRIGGER trg_participante_autorizacao
  BEFORE INSERT OR UPDATE ON participantes
  FOR EACH ROW EXECUTE FUNCTION public.fn_participante_autorizacao();

COMMIT;
