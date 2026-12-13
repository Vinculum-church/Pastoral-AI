import { createClient } from "@supabase/supabase-js";

interface Env {
  VITE_SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "public, max-age=60",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Avisos públicos de uma comunidade (para o Portal do Fiel, sem login).
 * Devolve os avisos da comunidade e os avisos paroquiais (sem comunidade)
 * da mesma paróquia. Só campos de exibição; nunca dados de pessoas.
 */
export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  const comunidadeId = new URL(request.url).searchParams.get("comunidade") || "";
  if (!UUID_RE.test(comunidadeId)) {
    return new Response(JSON.stringify({ error: "Comunidade inválida." }), { status: 400, headers });
  }
  if (!env.VITE_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return new Response(JSON.stringify({ avisos: [] }), { headers });
  }

  const db = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: comunidade } = await db
    .from("comunidades")
    .select("id, paroquia_id")
    .eq("id", comunidadeId)
    .maybeSingle();
  if (!comunidade) {
    return new Response(JSON.stringify({ avisos: [] }), { headers });
  }

  const { data, error } = await db
    .from("avisos")
    .select("id, titulo, conteudo, prioridade, created_at, comunidade_id")
    .eq("paroquia_id", comunidade.paroquia_id)
    .or(`comunidade_id.eq.${comunidade.id},comunidade_id.is.null`)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return new Response(JSON.stringify({ error: "Não foi possível carregar os avisos." }), { status: 500, headers });
  }
  return new Response(JSON.stringify({ avisos: data || [] }), { headers });
};
