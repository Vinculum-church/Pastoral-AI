/**
 * Lógica de IA compartilhada entre a função do Cloudflare (functions/api/ai.ts)
 * e o servidor de desenvolvimento (server.ts).
 *
 * A chave do Gemini fica SÓ no servidor (variável GEMINI_API_KEY, sem prefixo VITE_).
 * Antes ela ia dentro do site e qualquer visitante podia copiá-la.
 */

export type AiAction = 'plano' | 'liturgia' | 'roteiro';

const MODEL_FLASH = 'gemini-2.5-flash';
const MODEL_PRO = 'gemini-2.5-pro';
const MAX_FIELD = 500;
const MAX_REQUEST = 2000;

const clip = (v: unknown, max = MAX_FIELD) => String(v ?? '').slice(0, max);

interface GeminiRequest {
  model: string;
  body: Record<string, unknown>;
}

export function buildAiRequest(action: AiAction, input: Record<string, unknown>): GeminiRequest {
  if (action === 'plano') {
    const etapa = clip(input.etapa);
    const tempo = clip(input.tempo);
    const pedido = clip(input.pedido, MAX_REQUEST);
    return {
      model: MODEL_FLASH,
      body: {
        systemInstruction: { parts: [{ text: 'Você é um assistente pastoral especializado em catequese católica.' }] },
        contents: [{
          role: 'user',
          parts: [{
            text: `Atue como um catequista católico experiente e fiel ao magistério.
Crie um plano de encontro detalhado com a seguinte estrutura:
1. Tema e Objetivo
2. Acolhida e Oração Inicial
3. Leitura Bíblica (indicar passagem apropriada)
4. Desenvolvimento do Tema (Dinâmica ou Explicação)
5. Atividade Prática
6. Oração Final

Contexto do Encontro:
- Etapa Catequética: ${etapa}
- Tempo Litúrgico: ${tempo}
- Solicitação Específica: ${pedido}

Utilize uma linguagem acolhedora e adequada à faixa etária da etapa informada.`,
          }],
        }],
      },
    };
  }

  if (action === 'liturgia') {
    const data = clip(input.data, 40);
    const etapa = clip(input.etapa);
    return {
      model: MODEL_FLASH,
      body: {
        contents: [{
          role: 'user',
          parts: [{ text: `Para a data ${data} e uma turma de catequese da etapa '${etapa}', forneça sugestões litúrgicas e pastorais.` }],
        }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              santo: { type: 'STRING', description: 'O Santo do dia ou Solenidade litúrgica católica.' },
              vida_breve: { type: 'STRING', description: 'Uma frase curta e inspiradora sobre quem foi este santo ou o significado da solenidade (máx 20 palavras).' },
              cor: { type: 'STRING', description: 'A cor litúrgica (Verde, Branco, Vermelho, Roxo ou Rosa).' },
              leituras: { type: 'STRING', description: 'As referências bíblicas da liturgia diária (1ª Leitura, Salmo, Evangelho).' },
              tema_sugerido: { type: 'STRING', description: 'Um tema curto para o encontro baseado na liturgia ou no santo.' },
              ideia_dinamica: { type: 'STRING', description: 'Uma sugestão muito breve (1 frase) de atividade prática.' },
            },
            required: ['santo', 'vida_breve', 'cor', 'leituras', 'tema_sugerido', 'ideia_dinamica'],
          },
        },
      },
    };
  }

  // roteiro
  const data = clip(input.data, 40);
  const etapa = clip(input.etapa);
  const pedido = clip(input.pedido, MAX_REQUEST);
  const lit = (input.liturgia && typeof input.liturgia === 'object') ? input.liturgia as Record<string, unknown> : null;
  const liturgyContext = lit
    ? `Liturgia do dia: ${clip(lit.santo)} (${clip(lit.vida_breve)}). Leituras: ${clip(lit.leituras)}.`
    : `Data: ${data}.`;
  return {
    model: MODEL_PRO,
    body: {
      systemInstruction: { parts: [{ text: 'Você é um coordenador de catequese sábio e prático. Suas respostas são estruturadas para serem lidas e aplicadas diretamente na sala.' }] },
      contents: [{
        role: 'user',
        parts: [{
          text: `Crie um Roteiro de Encontro de Catequese detalhado e pronto para uso.

Informações:
- Data: ${data}
- Turma/Etapa: ${etapa}
- ${liturgyContext}
- PEDIDO ESPECIAL DO CATEQUISTA: "${pedido}"

O roteiro deve conectar a liturgia do dia com o pedido do catequista.
Estrutura do Roteiro (Use Markdown):
1. 🎯 Objetivo do Encontro
2. 🙏 Oração Inicial (Sugira uma oração específica)
3. 📖 Aprofundamento (Como explicar o tema para esta idade)
4. 🎨 Dinâmica/Atividade (Passo a passo breve)
5. ✨ Encerramento`,
        }],
      }],
    },
  };
}

export const isAiAction = (v: unknown): v is AiAction => v === 'plano' || v === 'liturgia' || v === 'roteiro';

/** Chama o Gemini pela API REST e devolve o texto da resposta. */
export async function callGemini(apiKey: string, req: GeminiRequest): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${req.model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(req.body),
    }
  );
  if (!res.ok) throw new Error(`Gemini respondeu ${res.status}`);
  const data: any = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.map((p: any) => p?.text || '').join('');
}

/** Pedidos ao assistente por pessoa por dia (horário de Brasília). Ajuste com AI_DAILY_LIMIT. */
export const LIMITE_DIARIO_IA_PADRAO = 60;
export const limiteDiarioIA = (valor?: string | null): number => {
  const n = Number.parseInt(String(valor ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : LIMITE_DIARIO_IA_PADRAO;
};
