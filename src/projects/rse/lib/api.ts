import { SYSTEM_PROMPT } from './systemPrompt';
import type { Message, RSEResponse } from '../types';

const ANTHROPIC_API = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-6';

function extractJson(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenced) return fenced[1].trim();
  const first = trimmed.indexOf('{');
  const last = trimmed.lastIndexOf('}');
  if (first !== -1 && last !== -1 && last > first) {
    return trimmed.slice(first, last + 1);
  }
  return trimmed;
}

function validateResponse(obj: unknown): obj is RSEResponse {
  if (typeof obj !== 'object' || obj === null) return false;
  const r = obj as Record<string, unknown>;
  return (
    typeof r.scenario_title === 'string' &&
    typeof r.situation_summary === 'string' &&
    Array.isArray(r.current_conditions) &&
    Array.isArray(r.branches) &&
    r.branches.length >= 2 &&
    typeof r.recommended_path === 'string' &&
    typeof r.recommended_reason === 'string' &&
    typeof r.escalation_required === 'boolean'
  );
}

export async function runSimulation(
  history: Message[],
  userPrompt: string,
  apiKey: string,
): Promise<RSEResponse> {
  const messages: Message[] = [
    ...history,
    { role: 'user', content: userPrompt },
  ];

  const res = await fetch(ANTHROPIC_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 8192,
      system: SYSTEM_PROMPT,
      messages,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API error ${res.status}: ${body}`);
  }

  const data = await res.json() as {
    content: { type: string; text: string }[];
    stop_reason?: string;
  };
  const textBlock = data.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('No text content in API response');

  if (data.stop_reason === 'max_tokens') {
    throw new Error(
      'Simulation response was truncated by max_tokens limit. Try a shorter scenario or raise max_tokens further in api.ts.',
    );
  }

  const jsonText = extractJson(textBlock.text);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error(`Failed to parse simulation response as JSON. Raw: ${textBlock.text.slice(0, 200)}`);
  }

  if (!validateResponse(parsed)) {
    throw new Error('Simulation response missing required fields. Check the API response schema.');
  }

  return parsed;
}
