import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from '@google/genai';

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const {
      currentScore = 1150,
      targetScore = 1500,
      examDate = '2026-12-05',
      hoursPerWeek = 8,
      weakDomains = [],
      errorSummary = '',
    } = req.body || {};

    const ai = getGeminiClient();
    const todayStr = new Date().toISOString().split('T')[0];
    const prompt = `Build a personalized Digital SAT study plan starting today (${todayStr}) up to exam date ${examDate}.
Student profile:
- Current estimated score: ${currentScore}
- Target score: ${targetScore}
- Weekly study budget: ${hoursPerWeek} hours/week
- Priority domains / focus areas: ${Array.isArray(weakDomains) && weakDomains.length ? weakDomains.join(', ') : 'Balanced Reading & Writing and Math'}
- Error notebook summary: ${errorSummary || 'No logged mistakes yet — establish diagnostic baseline and core concept drills.'}

Generate 14 to 20 specific, high-impact study sessions ordered chronologically.`;

    const models = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-flash-latest'];
    let lastError: any = null;

    for (const model of models) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                sessions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      week: { type: Type.INTEGER },
                      dayLabel: { type: Type.STRING },
                      scheduledDate: { type: Type.STRING },
                      title: { type: Type.STRING },
                      section: { type: Type.STRING },
                      domain: { type: Type.STRING },
                      actionTab: { type: Type.STRING },
                      durationMinutes: { type: Type.INTEGER },
                      notes: { type: Type.STRING },
                    },
                    required: ['week', 'dayLabel', 'scheduledDate', 'title', 'section', 'domain', 'actionTab', 'durationMinutes', 'notes'],
                  },
                },
              },
              required: ['summary', 'sessions'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}');
        if (parsed && Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
          return res.status(200).json(parsed);
        }
      } catch (err: any) {
        lastError = err;
      }
    }

    return res.status(503).json({
      error: 'Unable to generate AI study plan right now.',
      message: lastError?.message || 'AI service unavailable',
    });
  } catch (error: any) {
    return res.status(500).json({
      error: 'Failed to build study plan',
      message: error?.message || 'Unexpected error',
    });
  }
}
