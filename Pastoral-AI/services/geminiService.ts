import { supabase } from './supabaseClient';

/**
 * O assistente de IA roda no servidor (/api/ai). A chave do Gemini não fica
 * mais no navegador.
 */
async function askAi(action: 'plano' | 'liturgia' | 'roteiro', input: Record<string, unknown>): Promise<string> {
  const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  if (!token) throw new Error('Faça login para usar o assistente.');
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ action, input }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Erro ao falar com o assistente.');
  return String(data?.text || '');
}

export const generateCatecheticalPlan = async (
  etapa: string,
  tempo: string,
  userPrompt: string
): Promise<string> => {
  try {
    const text = await askAi('plano', { etapa, tempo, pedido: userPrompt });
    return text || 'Não foi possível gerar o plano neste momento.';
  } catch (error) {
    console.error('Erro ao gerar plano:', error);
    return 'Ocorreu um erro ao comunicar com o assistente. Tente novamente em instantes.';
  }
};

export interface LiturgySuggestion {
  santo: string;
  vida_breve: string;
  cor: string;
  leituras: string;
  tema_sugerido: string;
  ideia_dinamica: string;
}

export const getLiturgicalSuggestions = async (date: string, etapaContext: string): Promise<LiturgySuggestion | null> => {
  try {
    const text = await askAi('liturgia', { data: date, etapa: etapaContext });
    if (!text) return null;
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson) as LiturgySuggestion;
  } catch (error) {
    console.error('Erro ao buscar sugestão litúrgica:', error);
    return null;
  }
};

export const generateMeetingScript = async (
  date: string,
  etapa: string,
  liturgyInfo: LiturgySuggestion | null,
  userCustomRequest: string
): Promise<string> => {
  try {
    return await askAi('roteiro', { data: date, etapa, liturgia: liturgyInfo, pedido: userCustomRequest });
  } catch (error) {
    console.error('Erro ao gerar roteiro:', error);
    return 'Erro ao gerar roteiro. Tente novamente.';
  }
};
