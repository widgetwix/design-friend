// The one small server Design Friend needs: it writes the five paragraphs.
//
// It keeps the API key private, and it never takes text to write about from the
// browser, apart from the short notes. It receives which rooms were kept and
// which items were circled, then works out the facts itself. That stops anyone
// using this address, and your key, for something else.
import deck from '../src/data/deck.json';
import { SCHEMA, writeRead } from '../src/lib/editor';
import { buildEvidence } from '../src/lib/evidence';
import { cleanMarks } from '../src/lib/marks';

const MAX_BODY = 20_000;
const ACTIONS = ['keep', 'pass', 'skip'];

function cleanHistory(history) {
  if (!Array.isArray(history)) return [];
  const seen = new Set();
  return history.flatMap((h) => {
    const known = deck.some((c) => c.id === h?.id) && ACTIONS.includes(h.action);
    if (!known || seen.has(h.id)) return [];
    seen.add(h.id);
    return [{ id: h.id, action: h.action }];
  });
}

const askClaude = (env, signal) => async (text) => {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2026-10-21',
    },
    body: JSON.stringify({
      model: env.MODEL,
      max_tokens: 6000, // thinking counts towards this; the read itself is short
      messages: [{ role: 'user', content: text }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
    }),
    signal,
  });
  if (!response.ok) throw new Error(`Claude API answered ${response.status}`);
  const message = await response.json();
  if (message.stop_reason !== 'end_turn') throw new Error(`Claude stopped: ${message.stop_reason}`);
  return JSON.parse(message.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
};

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin');
    const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).includes(origin);
    const headers = {
      vary: 'origin',
      'cache-control': 'no-store',
      ...(allowed && {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'POST',
        'access-control-allow-headers': 'content-type',
      }),
    };
    const reply = (status, body) => Response.json(body, { status, headers });

    if (!allowed) return reply(403, { error: 'This site is not allowed to ask for reads.' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply(405, { error: 'Send a POST request.' });

    const visitor = request.headers.get('cf-connecting-ip') ?? 'unknown';
    const { success } = await env.READS_PER_MINUTE.limit({ key: visitor });
    if (!success) return reply(429, { error: 'Too many reads. Try again in a minute.' });

    let body;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY) return reply(413, { error: 'That is too much to read.' });
      body = JSON.parse(text);
    } catch {
      return reply(400, { error: 'That was not valid JSON.' });
    }

    const history = cleanHistory(body?.history);
    const marks = cleanMarks(deck, body?.marks);
    const { profile, facts } = buildEvidence(deck, history, marks);
    if (profile.status !== 'complete' || !marks.length) {
      return reply(422, { error: 'A read needs at least ten rooms and one circled item.' });
    }

    try {
      const paragraphs = await writeRead(askClaude(env, AbortSignal.timeout(55_000)), facts);
      return reply(200, { paragraphs });
    } catch (error) {
      // The reason goes to your own log. Notes and answers are never logged.
      console.error(error.message.split(':')[0]);
      return reply(502, { error: 'The read could not be written just now.' });
    }
  },
};
