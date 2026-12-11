import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env';
import {
  AiTriageResult,
  aiTriageResultSchema,
  CATEGORIES,
  IncidentCategory,
  IncidentSentiment,
  IncidentUrgency,
  SENTIMENTS,
  URGENCIES,
} from '../schemas/incident.schema';

export const AI_FALLBACK_RESULT: AiTriageResult = {
  category: 'General Inquiry',
  sentiment: 'Neutral',
  urgency: 'Medium',
  summary: 'Automated AI analysis failed; requires manual review.',
};

const GEMINI_TIMEOUT_MS = 15_000;

export function stripMarkdownCodeFence(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1] !== undefined) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

export function parseAndValidateAiResponse(rawText: string): AiTriageResult {
  const cleaned = stripMarkdownCodeFence(rawText);
  const parsed: unknown = JSON.parse(cleaned);
  return aiTriageResultSchema.parse(parsed);
}

export function analyzeWithMock(messageText: string): AiTriageResult {
  const text = messageText.toLowerCase();

  const isBilling =
    /\b(bayar|pembayaran|tagihan|invoice|refund|saldo|transfer|terpotong|double charge|billing|payment|charged|deducted)\b/.test(
      text
    );
  const isBug =
    /\b(force close|crash|error|bug|down|gagal|tidak bisa|hang|freeze|blank|lambat|lemot|broken|failed|500|timeout)\b/.test(
      text
    );
  const isFeature =
    /\b(fitur|feature|usulan|sarankan|saran|tambahkan|request|dark mode|export|peningkatan|improvement|wishlist)\b/.test(
      text
    );

  let category: IncidentCategory = 'General Inquiry';
  if (isBug && !isFeature) {
    category = 'Bug/Technical Issue';
  } else if (isBilling) {
    category = 'Billing';
  } else if (isFeature) {
    category = 'Feature Request';
  }

  // If both payment failure and technical crash are present, prioritize Billing for payment-specific issues unless explicitly a crash
  if (isBilling && isBug && !/\b(force close|crash|hang|freeze|blank)\b/.test(text)) {
    category = 'Billing';
  }

  const isCritical =
    /\b(force close|crash|down|outage|double charge|terpotong dua kali|hacked|breach|darurat|critical|tidak bisa bayar|semua user)\b/.test(
      text
    );
  const isHigh =
    /\b(urgent|segera|parah|gagal bayar|error|tidak bisa login|tidak bisa akses|pembayaran gagal|hilang|refund)\b/.test(
      text
    );
  const isPositive =
    /\b(terima kasih|bagus|mantap|keren|suka|membantu|thanks|thank you|great|awesome|love)\b/.test(
      text
    );
  const isNegative =
    isCritical ||
    isHigh ||
    /\b(kecewa|buruk|jelek|parah|kesal|marah|lambat|lemot|susah|gagal|error|crash|force close|terpotong)\b/.test(
      text
    );

  let urgency: IncidentUrgency = 'Low';
  if (isCritical) {
    urgency = 'Critical';
  } else if (isHigh) {
    urgency = 'High';
  } else if (category === 'Bug/Technical Issue' || category === 'Billing') {
    urgency = 'Medium';
  }

  let sentiment: IncidentSentiment = 'Neutral';
  if (isNegative) {
    sentiment = 'Negative';
  } else if (isPositive) {
    sentiment = 'Positive';
  }

  const cleanSnippet = messageText.replace(/\[SIMULATE_[A-Z0-9_]+\]/g, '').trim();
  const truncated =
    cleanSnippet.length > 100 ? `${cleanSnippet.slice(0, 97)}...` : cleanSnippet;

  let summary: string;
  switch (category) {
    case 'Bug/Technical Issue':
      summary = `Customer reported a technical issue: "${truncated}". Investigate logs and escalate to engineering if reproducible.`;
      break;
    case 'Billing':
      summary = `Customer raised a billing concern: "${truncated}". Verify transaction status and follow up with billing support.`;
      break;
    case 'Feature Request':
      summary = `Customer suggested a feature improvement: "${truncated}". Log feedback into the product backlog for review.`;
      break;
    default:
      summary = `Customer submitted a general inquiry: "${truncated}". Provide standard support assistance.`;
      break;
  }

  return aiTriageResultSchema.parse({
    category,
    sentiment,
    urgency,
    summary,
  });
}

async function analyzeWithGemini(messageText: string): Promise<AiTriageResult> {
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

  const prompt = [
    'You are an incident triage assistant for customer support.',
    'Analyze the following customer message and classify it strictly according to the JSON schema.',
    'Keep "summary" concise and actionable (maximum 2 sentences).',
    '',
    `Customer Message: """${messageText}"""`,
  ].join('\n');

  const requestPromise = ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: [...CATEGORIES],
          },
          sentiment: {
            type: Type.STRING,
            enum: [...SENTIMENTS],
          },
          urgency: {
            type: Type.STRING,
            enum: [...URGENCIES],
          },
          summary: {
            type: Type.STRING,
            description: 'Actionable summary of the issue in at most 2 sentences.',
          },
        },
        required: ['category', 'sentiment', 'urgency', 'summary'],
      },
    },
  });

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    setTimeout(() => {
      reject(new Error(`Gemini API request timed out after ${GEMINI_TIMEOUT_MS}ms`));
    }, GEMINI_TIMEOUT_MS);
  });

  const response = await Promise.race([requestPromise, timeoutPromise]);
  const rawText = response.text;

  if (!rawText) {
    throw new Error('Gemini API returned an empty response');
  }

  return parseAndValidateAiResponse(rawText);
}

export async function analyzeMessage(messageText: string): Promise<AiTriageResult> {
  const shouldUseMock = env.USE_MOCK_AI || !env.GEMINI_API_KEY.trim();

  if (shouldUseMock) {
    console.log('[AI] Analyzing message with rule-based mock analyzer');
    return analyzeWithMock(messageText);
  }

  try {
    console.log(`[AI] Analyzing message with Gemini (${env.GEMINI_MODEL})`);
    return await analyzeWithGemini(messageText);
  } catch (error) {
    console.error(
      '[AI] Gemini triage failed, falling back to safe default:',
      error instanceof Error ? error.message : error
    );
    return { ...AI_FALLBACK_RESULT };
  }
}

