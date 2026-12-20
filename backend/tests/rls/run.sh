#!/usr/bin/env bash
# Testes das regras de acesso (RLS) do Vínculo num Postgres local e descartável.
#
#   bash backend/tests/rls/run.sh
#
# Precisa do PostgreSQL 15+ instalado (initdb, pg_ctl e psql no PATH, ou em PG_BIN).
# Não toca no Supabase: cria um banco temporário, aplica o schema e as migrações
# duas vezes (para provar que podem rodar de novo) e tenta os ataques de ataques.sql.
# Se backend/migrations/fase0_lider_so_turma.sql existir (variante opcional), ela
# também é aplicada e testada com ataques_lider_turma.sql.
set -euo pipefail

AQUI="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$(cd "$AQUI/../.." && pwd)"
MIG="$BACKEND/migrations"
if [ -z "${PG_BIN:-}" ]; then
  PG_BIN="$(dirname "$(command -v pg_ctl 2>/dev/null || ls -d /usr/lib/postgresql/*/bin/pg_ctl 2>/dev/null | tail -1)")"
fi
[ -x "$PG_BIN/pg_ctl" ] || { echo "PostgreSQL não encontrado. Instale ou defina PG_BIN."; exit 2; }

TMP="$(mktemp -d)"
PORTA="${PG_PORTA:-55432}"
limpar() { "$PG_BIN/pg_ctl" -D "$TMP/dados" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap limpar EXIT

"$PG_BIN/initdb" -D "$TMP/dados" -U postgres -A trust >/dev/null
"$PG_BIN/pg_ctl" -D "$TMP/dados" -o "-k $TMP -p $PORTA -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null
PSQL=("$PG_BIN/psql" -X -q -h "$TMP" -p "$PORTA" -U postgres -d postgres -v ON_ERROR_STOP=1)

aplicar() { echo "  · $(basename "$1")"; PGOPTIONS="-c client_min_messages=warning" "${PSQL[@]}" -f "$1" >/dev/null; }

echo "Montando o banco de teste"
aplicar "$AQUI/00_stub_supabase.sql"
aplicar "$BACKEND/supabase_schema.sql"
aplicar "$AQUI/01_tabelas_fora_do_repo.sql"
for m in add_comunidade_isolation add_comunidade_id_to_lideres add_foto_participantes; do
  aplicar "$MIG/$m.sql"
done

echo "Aplicando as migrações da Fase 0 (duas vezes cada)"
for m in fase0_seguranca_rls fase0_fotos_privadas fase1_escola_materiais fase0_protecoes_extra; do
  aplicar "$MIG/$m.sql"
  aplicar "$MIG/$m.sql"
done

LIDER_TURMA=0
if [ -f "$MIG/fase0_lider_so_turma.sql" ]; then
  echo "Aplicando a variante: líder só na própria turma (duas vezes)"
  aplicar "$MIG/fase0_lider_so_turma.sql"
  aplicar "$MIG/fase0_lider_so_turma.sql"
  LIDER_TURMA=1
fi

echo "Tentando os ataques"
SAIDA="$("${PSQL[@]}" -f "$AQUI/ataques.sql" 2>&1)" || { echo "$SAIDA" | grep -E "FALHOU|ERROR" | head -20; echo "✗ Um teste falhou."; exit 1; }
if [ "$LIDER_TURMA" = 1 ]; then
  EXTRA="$("${PSQL[@]}" -f "$AQUI/ataques_lider_turma.sql" 2>&1)" || { echo "$EXTRA" | grep -E "FALHOU|ERROR" | head -20; echo "✗ Um teste da variante falhou."; exit 1; }
  SAIDA="$SAIDA
$EXTRA"
fi
OK=$(echo "$SAIDA" | grep -c "ok:" || true)
echo "$SAIDA" | grep "ok:" | sed 's/^.*ok:/  ✓/'
echo "✓ $OK verificações passaram."
