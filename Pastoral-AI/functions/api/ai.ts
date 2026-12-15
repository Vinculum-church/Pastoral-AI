import { createClient } from "@supabase/supabase-js";
import { buildAiRequest, callGemini, isAiAction, limiteDiarioIA } from "../../shared/ai";

interface Env {
  VITE_SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  GEMINI_API_KEY: string;
  AI_DAILY_LIMIT?: string;
}

const headers = { "Content-Type": "application/json" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

/**
 * Assistente de IA (plano de encontro, sugestão litúrgica e roteiro).
 * Só para usuários logados com perfil no sistema; a chave do Gemini nunca sai do servidor.
 */
export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  if (!env.GEMINI_API_KEY) return json({ error: "Assistente de IA não configurado." }, 503);
  if (!env.VITE_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Supabase não configurado." }, 503);

  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Faça login para usar o assistente." }, 401);

  const db = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user }, error: authError } = await db.auth.getUser(token);
  if (authError || !user) return json({ error: "Sessão inválida. Faça login novamente." }, 401);
  const { data: profile } = await db.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profile) return json({ error: "Perfil não encontrado." }, 403);

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Requisição inválida." }, 400);
  }
  if (!isAiAction(body?.action)) return json({ error: "Ação inválida." }, 400);

  // Limite diário por pessoa: protege a cota (e a conta) do Gemini contra abuso.
  const limite = limiteDiarioIA(env.AI_DAILY_LIMIT);
  const { data: uso, error: usoError } = await db.rpc("fn_registrar_uso_ia", { uid: user.id, limite });
  if (usoError) {
    console.error("Erro ao registrar uso da IA:", usoError);
    return json({ error: "Assistente indisponível no momento." }, 503);
  }
  if (uso === -1) return json({ error: `Você chegou ao limite de ${limite} pedidos ao assistente hoje. Amanhã libera de novo.` }, 429);

  try {
    const text = await callGemini(env.GEMINI_API_KEY, buildAiRequest(body.action, body.input || {}));
    return json({ text });
  } catch (err) {
    console.error("Erro no assistente de IA:", err);
    return json({ error: "O assistente não respondeu. Tente novamente." }, 502);
  }
};
