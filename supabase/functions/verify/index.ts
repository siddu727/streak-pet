// Supabase Edge Function (Deno). Deploy: supabase functions deploy verify
// Secrets: supabase secrets set ANTHROPIC_API_KEY=... CHALLENGE_SECRET=<random>
import Anthropic from 'npm:@anthropic-ai/sdk';

const client = new Anthropic(); // reads ANTHROPIC_API_KEY
const SECRET = Deno.env.get('CHALLENGE_SECRET') ?? 'dev-secret';
const WINDOW_MS = 45_000;

const CHALLENGES = [
  'hold up 2 fingers (peace sign)', 'give a thumbs up', 'hold up 3 fingers', 'make an OK sign with your hand',
  'hold up 4 fingers', 'make a fist', 'point at the main object', 'show an open palm',
];

const TASK_RULES: Record<string, string> = {
  focus: 'A laptop/desk/work setup or study material that is clearly in active use.',
  gym: 'A real gym or workout setting: weights, machines, mats, or the person exercising.',
  wake: 'A bathroom sink, toothbrush, or the person freshly up in the morning.',
  read: 'An open physical book or e-reader with readable page text.',
  water: 'A water bottle or glass of water, ideally being drunk from.',
  custom: 'Evidence matching the task title.',
};

async function sign(data: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return json({});
  const body = await req.json();

  // Step 1: issue a signed random challenge.
  if (body.action === 'challenge') {
    const challenge = CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
    const issuedAt = Date.now();
    const token = await sign(`${challenge}|${issuedAt}`);
    return json({ challenge, issuedAt, token, windowMs: WINDOW_MS });
  }

  // Step 2: judge the photo.
  const { kind, title, challenge, issuedAt, token, imageBase64 } = body;
  if (token !== (await sign(`${challenge}|${issuedAt}`))) return json({ verdict: 'fail', reason: 'Invalid challenge.' }, 400);
  if (Date.now() - issuedAt > WINDOW_MS + 10_000) return json({ verdict: 'fail', reason: 'Too slow — the challenge expired. Try again.' });

  const res = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    max_tokens: 2000,
    output_config: {
      effort: 'low',
      format: {
        type: 'json_schema',
        schema: {
          type: 'object',
          properties: {
            verdict: { type: 'string', enum: ['pass', 'fail', 'retry'] },
            reason: { type: 'string' },
            hype: { type: 'string' },
          },
          required: ['verdict', 'reason', 'hype'],
          additionalProperties: false,
        },
      },
    },
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
        { type: 'text', text:
`You verify habit-tracker proof photos. Be strict but fair.
Task: "${title}" (type: ${kind}). Expected evidence: ${TASK_RULES[kind] ?? TASK_RULES.custom}
The user was told to: ${challenge}.

Pass only if BOTH the task evidence AND the hand gesture are clearly visible in a real live scene.
Fail if: gesture missing/wrong, photo of a screen/monitor/printed picture (moiré, bezels, pixel grid), obvious stock/AI image, or unrelated scene.
Use "retry" if it is plausibly genuine but unclear (blurry, gesture cut off).
reason: one short sentence for the user. hype: on pass, one short hype line in Gen-Z brainrot tone; otherwise a light roast.` },
      ],
    }],
  });

  if (res.stop_reason === 'refusal') return json({ verdict: 'retry', reason: 'Could not check that photo. Try another angle.', hype: '' });
  const text = res.content.find(b => b.type === 'text');
  return json(text ? JSON.parse(text.text) : { verdict: 'retry', reason: 'No answer from checker.', hype: '' });
});
