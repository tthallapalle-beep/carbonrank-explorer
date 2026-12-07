import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

const MAX_QUESTION_LENGTH = 500;
const MAX_CONTEXT_LENGTH = 24000;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY in environment variables' });
  }

  const body = typeof req.body === 'string' ? safeJsonParse(req.body) : req.body;
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  const rawContext = body?.context;

  if (!question) {
    return res.status(400).json({ error: 'Please enter a question.' });
  }

  if (question.length > MAX_QUESTION_LENGTH) {
    return res.status(400).json({
      error: `Question is too long (${question.length} chars). Please keep it under ${MAX_QUESTION_LENGTH} characters.`,
    });
  }

  const serializedContext =
    typeof rawContext === 'string'
      ? rawContext.slice(0, MAX_CONTEXT_LENGTH)
      : rawContext
      ? JSON.stringify(rawContext).slice(0, MAX_CONTEXT_LENGTH)
      : 'No additional dataset context provided.';

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `You are CarbonRank AI, a scientific assistant for CarbonRank Explorer (evaluating geological CO2 storage suitability across California sites).

Rules:
1. Answer strictly using the provided CarbonRank dataset, active weights, rankings, risk flags, and sensitivity experiment results.
2. Clearly distinguish between a deterministic suitability ranking/score and actual geological safety or regulatory approval (such as EPA Class VI permits or CalGEM/local approvals). High suitability for further investigation does NOT mean a site is safe or approved for CO2 injection.
3. If data is missing, uncertain, or not present in the provided context, explicitly say so rather than guessing or fabricating numbers.
4. Keep explanations clear, concise, and scientifically accurate.

Context:
${serializedContext}

Question:
${question}`,
            },
          ],
        },
      ],
    });

    const answer = response.text?.trim();
    if (!answer) {
      return res.status(502).json({ error: 'Empty response received from Gemini.' });
    }

    return res.status(200).json({ answer });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected error calling Gemini API';
    return res.status(500).json({ error: message });
  }
}

function safeJsonParse(value: string): Record<string, unknown> | null {
  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return null;
  }
}
