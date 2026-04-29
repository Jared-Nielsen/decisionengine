/**
 * Browser-side Anthropic Messages API client.
 *
 * Uses `fetch` (no SDK) so we don't ship the Node-flavored @anthropic-ai/sdk
 * into the browser bundle. Calls go directly from the user's browser to
 * api.anthropic.com — possible only because we set
 * `anthropic-dangerous-direct-browser-access: true`. See env.ts for the
 * security implications.
 *
 * Features:
 *   - Streaming (SSE), yields text chunks via async generator.
 *   - Prompt caching: the system prompt is tagged with
 *     `cache_control: { type: 'ephemeral' }` so the long PRISM grounding
 *     block is reused between turns.
 *   - Model: claude-opus-4-7 (adaptive thinking is off by default; we leave
 *     it off to keep latency low for chat — the system prompt + dialog is
 *     not intelligence-bottlenecked).
 */

import { ANTHROPIC_API_KEY } from './env';

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

export const CLAUDE_MODEL = 'claude-opus-4-7';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface StreamChatOptions {
  /** Conversation history, oldest-first. */
  messages: ChatMessage[];
  /** System prompt — will be cache-controlled. */
  system: string;
  /** Optional volatile context appended after the cached system block. */
  contextHint?: string;
  /** Aborts the stream when fired. */
  signal?: AbortSignal;
  /** Override max output tokens. Default 2048. */
  maxTokens?: number;
}

/**
 * Streams a chat completion from Claude. Yields incremental text chunks;
 * the caller assembles them.
 *
 * Throws on auth/network errors. Aborting via `signal` ends the iterator
 * cleanly.
 */
export async function* streamChat(
  opts: StreamChatOptions,
): AsyncGenerator<string, void, void> {
  if (!ANTHROPIC_API_KEY) {
    throw new Error(
      'Anthropic API key is not configured. Set VITE_ANTHROPIC_API_KEY in .env.',
    );
  }

  // Cached system block (stable across turns) + optional volatile hint
  // appended without cache_control so it doesn't invalidate the cache.
  const systemBlocks: Array<Record<string, unknown>> = [
    {
      type: 'text',
      text: opts.system,
      cache_control: { type: 'ephemeral' },
    },
  ];
  if (opts.contextHint && opts.contextHint.trim().length > 0) {
    systemBlocks.push({
      type: 'text',
      text: opts.contextHint,
    });
  }

  const body = {
    model: CLAUDE_MODEL,
    max_tokens: opts.maxTokens ?? 2048,
    stream: true,
    system: systemBlocks,
    messages: opts.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  };

  const resp = await fetch(ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': ANTHROPIC_VERSION,
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify(body),
    signal: opts.signal,
  });

  if (!resp.ok || !resp.body) {
    let detail = '';
    try {
      detail = await resp.text();
    } catch {
      /* swallow */
    }
    throw new Error(
      `Claude API error ${resp.status}${detail ? `: ${detail.slice(0, 400)}` : ''}`,
    );
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE frames are separated by blank lines. Process completed frames.
      let sepIdx: number;
      while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
        const rawFrame = buffer.slice(0, sepIdx);
        buffer = buffer.slice(sepIdx + 2);

        // A frame is one or more lines; we only care about `data:` lines.
        for (const line of rawFrame.split('\n')) {
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          try {
            const evt = JSON.parse(data) as {
              type?: string;
              delta?: { type?: string; text?: string };
            };
            if (
              evt.type === 'content_block_delta' &&
              evt.delta?.type === 'text_delta' &&
              typeof evt.delta.text === 'string'
            ) {
              yield evt.delta.text;
            }
            // We ignore message_start, content_block_start/stop, message_delta,
            // ping, etc. — the caller only needs the visible text stream.
          } catch {
            // Ignore malformed frames; they're typically heartbeats.
          }
        }
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* noop */
    }
  }
}
