-- Ataques e fluxos normais contra as regras de acesso. Cada verificação que
-- passa imprime "ok:"; a primeira que falha para o script com "FALHOU".
\set ON_ERROR_STOP 1
SET client_min_messages = notice;

-- ─── Ferramentas de teste (schema próprio, apagado no fim) ──────────────────
CREATE SCHEMA teste;
GRANT USAGE ON SCHEMA teste TO anon, authenticated, service_role;

-- Condição verdadeira.
CREATE FUNCTION teste.ok(cond boolean, msg text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF cond IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', msg; END IF;
  RAISE NOTICE 'ok: %', msg;
END $$;

-- O comando tem de dar erro (regra barrou).
CREATE FUNCTION teste.barrado(sql text, msg text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE sql;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'ok: % (barrado)', msg;
    RETURN;
  END;
  RAISE EXCEPTION 'FALHOU: % (o comando passou)', msg;
END $$;

-- O comando tem de afetar exatamente N linhas (UPDATE/DELETE barrados pela RLS afetam 0).
CREATE FUNCTION teste.linhas(sql text, esperado int, msg text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  EXECUTE sql;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> esperado THEN RAISE EXCEPTION 'FALHOU: % (afetou %, esperado %)', msg, n, esperado; END IF;
  RAISE NOTICE 'ok: %', msg;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA teste TO anon, authenticated, service_role;

-- Entra como um usuário (sub = id do perfil) ou como visitante (null).
CREATE FUNCTION teste.como(uid uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', CASE WHEN uid IS NULL THEN '{}' ELSE json_build_object('sub', uid)::text END, true);
END $$;
GRANT EXECUTE ON FUNCTION teste.como(uuid) TO anon, authenticated, service_role;

-- ─── Dados: paróquia A (comunidades A1 e A2) e paróquia B (B1) ──────────────
INSERT INTO paroquias (id, nome) VALUES
  ('a0000000-0000-0000-0000-000000000000', 'Paróquia A'),
  ('b0000000-0000-0000-0000-000000000000', 'Paróquia B');
INSERT INTO comunidades (id, paroquia_id, nome) VALUES
  ('a1000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'A1'),
  ('a2000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'A2'),
  ('b1000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000000', 'B1');
INSERT INTO auth.users VALUES
  ('11111111-0000-0000-0000-000000000000'), ('22222222-0000-0000-0000-000000000000'),
  ('33333333-0000-0000-0000-000000000000'), ('44444444-0000-0000-0000-000000000000');
INSERT INTO profiles (id, nome, email, role, paroquia_id, comunidade_id) VALUES
  ('11111111-0000-0000-0000-000000000000', 'coordA1', 'c@a1', 'coordenador', 'a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000'),
  ('22222222-0000-0000-0000-000000000000', 'liderA1', 'l@a1', 'lider',       'a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000'),
  ('33333333-0000-0000-0000-000000000000', 'coordB1', 'c@b1', 'coordenador', 'b0000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000'),
  ('44444444-0000-0000-0000-000000000000', 'admin',   'ad@x', 'admin',       NULL, NULL);
INSERT INTO turmas (id, comunidade_id, paroquia_id, pastoral_type, etapa_nome, dia_encontro, horario) VALUES
  ('7a100000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Eucaristia', 'Sábado', '09:00'),
  ('7a200000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Crisma',     'Sábado', '09:00'),
  ('7b100000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000000', 'catequese', 'Crisma',     'Sábado', '09:00');
INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo) VALUES
  ('7a100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Menor A1'),
  ('7a200000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Menor A2'),
  ('7b100000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000000', 'catequese', 'Menor B1');
INSERT INTO solicitacoes (id, paroquia_id, comunidade_id, nome_completo, declara_responsavel, autoriza_dados, politica_versao) VALUES
  ('5a100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Sol A1', true, true, '2026-12-13'),
  ('5b100000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'Sol B1', true, true, '2026-12-13');

-- ─── Coordenação da comunidade A1 ───────────────────────────────────────────
BEGIN; SET LOCAL ROLE authenticated; SELECT teste.como('11111111-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT string_agg(nome_completo, ',') FROM participantes) = 'Menor A1', 'coordenação A1 vê só os participantes de A1');
SELECT teste.ok((SELECT count(*) FROM turmas) = 1, 'coordenação A1 vê só a turma de A1');
SELECT teste.ok((SELECT string_agg(nome_completo, ',') FROM solicitacoes) = 'Sol A1', 'coordenação A1 vê só as matrículas de A1');
SELECT teste.barrado($$INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo) VALUES ('7b100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'invasor')$$, 'coordenação A1 não grava em turma de outra paróquia');
SELECT teste.barrado($$INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo) VALUES ('7a100000-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-000000000000', 'catequese', 'invasor')$$, 'coordenação A1 não grava com a paróquia de outro');
SELECT teste.linhas($$UPDATE participantes SET nome_completo = 'x' WHERE nome_completo = 'Menor B1'$$, 0, 'coordenação A1 não altera participante de B1');
SELECT teste.linhas($$DELETE FROM participantes WHERE nome_completo = 'Menor A2'$$, 0, 'coordenação A1 não apaga participante de A2');
SELECT teste.linhas($$UPDATE participantes SET observacoes = 'ok' WHERE nome_completo = 'Menor A1'$$, 1, 'coordenação A1 altera o próprio participante');
SELECT teste.barrado($$UPDATE profiles SET role = 'admin' WHERE id = auth.uid()$$, 'ninguém se promove a admin pelo navegador');
SELECT teste.barrado($$UPDATE profiles SET paroquia_id = 'b0000000-0000-0000-0000-000000000000' WHERE id = auth.uid()$$, 'ninguém muda de paróquia pelo navegador');
SELECT teste.linhas($$UPDATE profiles SET foto_url = 'eu.jpg' WHERE id = auth.uid()$$, 1, 'cada um troca a própria foto');
SELECT teste.linhas($$UPDATE profiles SET nome = 'x' WHERE id = '33333333-0000-0000-0000-000000000000'$$, 0, 'ninguém altera o perfil de outra pessoa');
-- A prova da autorização não muda depois de enviada, nem pela coordenação.
CREATE TEMP TABLE antes AS SELECT autorizado_em FROM solicitacoes WHERE id = '5a100000-0000-0000-0000-000000000000';
UPDATE solicitacoes SET autorizado_em = '2020-01-01', autoriza_dados = false, status = 'aprovada' WHERE id = '5a100000-0000-0000-0000-000000000000';
SELECT teste.ok((SELECT s.autorizado_em = a.autorizado_em AND s.autoriza_dados AND s.status = 'aprovada' FROM solicitacoes s, antes a WHERE s.id = '5a100000-0000-0000-0000-000000000000'), 'coordenação aprova a matrícula, mas não altera a prova da autorização');
-- Ao aprovar, o participante herda a autorização gravada na matrícula.
INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo, solicitacao_id, autorizado_em, politica_versao)
  VALUES ('7a100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Sol A1', '5a100000-0000-0000-0000-000000000000', '2000-01-01', 'falsa');
SELECT teste.ok((SELECT p.autorizado_em = s.autorizado_em AND p.politica_versao = '2026-12-13' FROM participantes p JOIN solicitacoes s ON s.id = p.solicitacao_id WHERE p.nome_completo = 'Sol A1'), 'participante aprovado herda a autorização da matrícula (e ignora a data mandada pelo navegador)');
INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo, solicitacao_id)
  VALUES ('7a100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Outra pessoa', '5a100000-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT autorizado_em IS NULL AND solicitacao_id IS NULL FROM participantes WHERE nome_completo = 'Outra pessoa'), 'autorização de uma matrícula não vale para outra pessoa');
INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo, autorizado_em)
  VALUES ('7a100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Sem matrícula', now());
SELECT teste.ok((SELECT autorizado_em IS NULL FROM participantes WHERE nome_completo = 'Sem matrícula'), 'ninguém inventa autorização sem matrícula');
-- Escola Pastoral
SELECT teste.linhas($$INSERT INTO materiais (paroquia_id, comunidade_id, titulo, area, segmento, url) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Slides A1', 'escola', 'Catequese', 'https://drive.google.com/x')$$, 1, 'coordenação cadastra material da Escola para a própria comunidade');
SELECT teste.barrado($$INSERT INTO materiais (paroquia_id, comunidade_id, titulo, area, segmento, url) VALUES ('a0000000-0000-0000-0000-000000000000', NULL, 'Paróquia toda', 'escola', 'Catequese', 'https://drive.google.com/x')$$, 'coordenação não cadastra material para a paróquia inteira');
SELECT teste.barrado($$INSERT INTO materiais (paroquia_id, comunidade_id, titulo, area, segmento, url) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Link estranho', 'escola', 'Catequese', 'https://site-qualquer.com/x')$$, 'Escola só aceita link do Google Drive');
-- Fotos
SELECT teste.barrado($$INSERT INTO storage.objects (bucket_id, name) VALUES ('fotos', 'b0000000-0000-0000-0000-000000000000/x.jpg')$$, 'ninguém grava foto na pasta de outra paróquia');
SELECT teste.linhas($$INSERT INTO storage.objects (bucket_id, name) VALUES ('fotos', 'a0000000-0000-0000-0000-000000000000/x.jpg')$$, 1, 'coordenação grava foto na pasta da própria paróquia');
-- Assistente de IA: o contador é só do servidor
SELECT teste.barrado($$SELECT public.fn_registrar_uso_ia(auth.uid(), 1000)$$, 'usuário não mexe no próprio contador da IA');
SELECT teste.barrado($$SELECT * FROM public.uso_ia$$, 'usuário não lê o contador da IA');
ROLLBACK;

-- ─── Líder da comunidade A1 ────────────────────────────────────────────────
BEGIN; SET LOCAL ROLE authenticated; SELECT teste.como('22222222-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT count(*) FROM participantes WHERE nome_completo IN ('Menor A2', 'Menor B1')) = 0, 'líder de A1 não vê participantes de outras comunidades');
SELECT teste.ok((SELECT count(*) FROM solicitacoes) = 0, 'líder não vê matrículas');
SELECT teste.barrado($$UPDATE profiles SET role = 'coordenador' WHERE id = auth.uid()$$, 'líder não se promove a coordenador');
SELECT teste.barrado($$INSERT INTO avisos (paroquia_id, comunidade_id, titulo, conteudo) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'x', 'x')$$, 'líder não publica aviso');
SELECT teste.barrado($$INSERT INTO materiais (paroquia_id, comunidade_id, titulo, area, segmento, url) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'x', 'escola', 'Catequese', 'https://drive.google.com/x')$$, 'líder não cadastra material da Escola');
-- Com a variante "líder só na própria turma", este líder (sem turma cadastrada) nem consegue gravar.
DO $$ BEGIN
  INSERT INTO participantes (turma_id, paroquia_id, pastoral_type, nome_completo, solicitacao_id)
    VALUES ('7a100000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'catequese', 'Sol A1', '5a100000-0000-0000-0000-000000000000');
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
SELECT teste.ok(NOT EXISTS (SELECT 1 FROM participantes WHERE nome_completo = 'Sol A1' AND autorizado_em IS NOT NULL), 'líder não liga participante a matrícula (só quem aprova)');
ROLLBACK;

-- ─── Coordenação de outra paróquia (B1) ─────────────────────────────────────
BEGIN; SET LOCAL ROLE authenticated; SELECT teste.como('33333333-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT string_agg(nome_completo, ',') FROM participantes) = 'Menor B1', 'coordenação B1 vê só B1');
SELECT teste.linhas($$DELETE FROM participantes WHERE nome_completo = 'Menor A1'$$, 0, 'coordenação B1 não apaga participante de A');
SELECT teste.linhas($$UPDATE solicitacoes SET status = 'aprovada' WHERE id = '5a100000-0000-0000-0000-000000000000'$$, 0, 'coordenação B1 não aprova matrícula de A');
ROLLBACK;

-- ─── Visitante sem login (Portal do Fiel) ──────────────────────────────────
BEGIN; SET LOCAL ROLE anon; SELECT teste.como(NULL);
SELECT teste.ok((SELECT count(*) FROM participantes) = 0, 'visitante não vê participantes');
SELECT teste.ok((SELECT count(*) FROM profiles) = 0, 'visitante não vê perfis');
SELECT teste.ok((SELECT count(*) FROM solicitacoes) = 0, 'visitante não vê matrículas');
SELECT teste.linhas($$INSERT INTO solicitacoes (paroquia_id, comunidade_id, nome_completo, declara_responsavel, autoriza_dados, politica_versao) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Fiel ok', true, true, '2026-12-13')$$, 1, 'visitante envia matrícula com as duas autorizações');
SELECT teste.barrado($$INSERT INTO solicitacoes (paroquia_id, comunidade_id, nome_completo, declara_responsavel, autoriza_dados, politica_versao) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Sem autorização', true, false, '2026-12-13')$$, 'matrícula sem autorização dos dados é recusada');
SELECT teste.barrado($$INSERT INTO solicitacoes (paroquia_id, comunidade_id, nome_completo, declara_responsavel, autoriza_dados) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Sem versão', true, true)$$, 'matrícula sem versão da política é recusada');
SELECT teste.barrado($$INSERT INTO solicitacoes (paroquia_id, comunidade_id, nome_completo, declara_responsavel, autoriza_dados, politica_versao) VALUES ('a0000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', 'Misturada', true, true, '2026-12-13')$$, 'matrícula com comunidade de outra paróquia é recusada');
SELECT teste.barrado($$INSERT INTO solicitacoes (paroquia_id, comunidade_id, nome_completo, status, declara_responsavel, autoriza_dados, politica_versao) VALUES ('a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Já aprovada', 'aprovada', true, true, '2026-12-13')$$, 'visitante não envia matrícula já aprovada');
SELECT teste.barrado($$INSERT INTO storage.objects (bucket_id, name) VALUES ('fotos', 'a0000000-0000-0000-0000-000000000000/x.jpg')$$, 'visitante não grava foto');
ROLLBACK;

-- Data da autorização é a do banco, não a do navegador.
BEGIN; SET LOCAL ROLE anon; SELECT teste.como(NULL);
INSERT INTO solicitacoes (id, paroquia_id, comunidade_id, nome_completo, declara_responsavel, autoriza_dados, politica_versao, autorizado_em)
  VALUES ('5a200000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'Data forjada', true, true, '2026-12-13', '2001-01-01');
RESET ROLE;
SELECT teste.ok((SELECT autorizado_em > now() - interval '1 minute' FROM solicitacoes WHERE id = '5a200000-0000-0000-0000-000000000000'), 'data da autorização é gravada pelo banco, não pelo navegador');
ROLLBACK;

-- ─── Servidor (service_role) ────────────────────────────────────────────────
BEGIN; SET LOCAL ROLE service_role; SELECT teste.como(NULL);
SELECT teste.ok(public.fn_registrar_uso_ia('22222222-0000-0000-0000-000000000000', 2) = 1, 'IA: 1º pedido do dia conta 1');
SELECT teste.ok(public.fn_registrar_uso_ia('22222222-0000-0000-0000-000000000000', 2) = 2, 'IA: 2º pedido conta 2');
SELECT teste.ok(public.fn_registrar_uso_ia('22222222-0000-0000-0000-000000000000', 2) = -1, 'IA: 3º pedido passa do limite e é recusado');
SELECT teste.ok((SELECT chamadas FROM public.uso_ia WHERE user_id = '22222222-0000-0000-0000-000000000000') = 2, 'IA: pedido recusado não conta');
SELECT teste.ok(public.fn_registrar_uso_ia('11111111-0000-0000-0000-000000000000', 2) = 1, 'IA: limite é por pessoa');
ROLLBACK;

BEGIN; SELECT teste.como(NULL);
SELECT teste.linhas($$UPDATE profiles SET role = 'coordenador' WHERE nome = 'liderA1'$$, 1, 'servidor/admin ainda consegue mudar papel');
ROLLBACK;

-- ─── Admin ─────────────────────────────────────────────────────────────────
BEGIN; SET LOCAL ROLE authenticated; SELECT teste.como('44444444-0000-0000-0000-000000000000');
SELECT teste.ok((SELECT count(*) FROM participantes) = 3, 'admin vê todas as paróquias');
SELECT teste.linhas($$INSERT INTO materiais (paroquia_id, comunidade_id, titulo, area, segmento, url) VALUES ('a0000000-0000-0000-0000-000000000000', NULL, 'Formação paroquial', 'escola', 'Liturgia', 'https://docs.google.com/x')$$, 1, 'admin cadastra material da Escola para a paróquia inteira');
ROLLBACK;

DROP SCHEMA teste CASCADE;
