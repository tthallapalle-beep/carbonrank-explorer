import { GoogleGenAI } from '@google/genai';

interface AskRequestBody {
  question?: string;
  contextSummary?: string;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res
      .status(500)
      .json({ error: 'Missing GEMINI_API_KEY in environment variables' });
  }

  const body: AskRequestBody =
    typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  const question = (body.question || '').trim();
  if (!question) {
    return res.status(400).json({ error: 'Question is required' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: question,
      config: {
        systemInstruction: `You are the CarbonRank assistant for California's Central Valley & Northern Delta CO2 geologic storage explorer.
Answer concisely and accurately using ONLY the provided dataset context and general CO2 sequestration principles.
If a question asks about a site's score, rank, capacity, depth, well density, fault distance, USDW distance, EPA Class VI status, or sensitivity experiment results, cite the exact figures from context.
When data is not in the context, state that clearly rather than guessing.

DATASET CONTEXT:
${body.contextSummary || ''}`,
      },
    });

    return res.status(200).json({
      answer: response.text || 'No response generated.',
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Failed to query Gemini API',
    });
  }
}
