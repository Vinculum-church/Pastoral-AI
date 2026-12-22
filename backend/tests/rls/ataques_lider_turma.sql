-- Verificações extras da variante "líder só na própria turma"
-- (fase0_lider_so_turma.sql). Roda depois de ataques.sql, com os mesmos dados.
\set ON_ERROR_STOP 1
SET client_min_messages = notice;

CREATE SCHEMA teste;
GRANT USAGE ON SCHEMA teste TO anon, authenticated, service_role;
CREATE FUNCTION teste.ok(cond boolean, msg text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF cond IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', msg; END IF;
  RAISE NOTICE 'ok: %', msg;
END $$;
CREATE FUNCTION teste.barrado(sql text, msg text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE sql; EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'ok: % (barrado)', msg; RETURN; END;
  RAISE EXCEPTION 'FALHOU: % (o comando passou)', msg;
END $$;
CREATE FUNCTION teste.como(uid uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', CASE WHEN uid IS NULL THEN '{}' ELSE json_build_object('sub', uid)::text END, true);
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA teste TO anon, authenticated, service_role;

-- Uma segunda turma na comunidade A1, com outro catequizando e um encontro.
INSERT INTO turmas (id, comunidade_id, paroquia_id, pastoral_type, etapa_nome, dia_encontro, horario) VALUES
  ('7a300000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'perseveranca', 'Perseverança', 'Sábado', '15:00');
INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo) VALUES
  ('7a300000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'perseveranca', 'Outra turma A1');
INSERT INTO encontros (id, turma_id, data, tema) VALUES
  ('e7a30000-0000-0000-0000-000000000000', '7a300000-0000-0000-0000-000000000000', '2026-12-12', 'Encontro da outra turma'),
  ('e7a10000-0000-0000-0000-000000000000', '7a100000-0000-0000-0000-000000000000', '2026-12-12', 'Encontro da turma do líder');
-- O líder de A1 está cadastrado só na turma Eucaristia (7a1).
INSERT INTO lideres (paroquia_id, comunidade_id, pastoral_type, turma_id, nome, email) VALUES
  ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'catequese', '7a100000-0000-0000-0000-000000000000', 'liderA1', 'L@A1 ');

BEGIN; SET LOCAL ROLE authenticated; SELECT teste.como('22222222-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT string_agg(nome_completo, ',') FROM participantes) = 'Menor A1', 'líder vê só os participantes da própria turma');
SELECT teste.ok((SELECT string_agg(tema, ',') FROM encontros) = 'Encontro da turma do líder', 'líder vê só os encontros da própria turma');
SELECT teste.barrado($$INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo) VALUES ('7a300000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'perseveranca', 'x')$$, 'líder não matricula em outra turma da comunidade');
SELECT teste.barrado($$INSERT INTO encontros (turma_id, data, tema) VALUES ('7a300000-0000-0000-0000-000000000000', '2026-12-19', 'x')$$, 'líder não cria encontro em outra turma');
WITH novo AS (INSERT INTO encontros (turma_id, data, tema) VALUES ('7a100000-0000-0000-0000-000000000000', '2026-12-19', 'ok') RETURNING 1)
SELECT teste.ok((SELECT count(*) FROM novo) = 1, 'líder cria encontro na própria turma');
ROLLBACK;

BEGIN; SET LOCAL ROLE authenticated; SELECT teste.como('11111111-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT count(*) FROM participantes WHERE nome_completo IN ('Menor A1', 'Outra turma A1')) = 2, 'coordenação continua vendo todas as turmas da comunidade');
SELECT teste.ok((SELECT count(*) FROM encontros) = 2, 'coordenação continua vendo todos os encontros da comunidade');
ROLLBACK;

BEGIN; SET LOCAL ROLE authenticated; SELECT teste.como('33333333-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT count(*) FROM participantes WHERE nome_completo = 'Outra turma A1') = 0, 'coordenação de outra paróquia continua sem ver A1');
ROLLBACK;

DROP SCHEMA teste CASCADE;
