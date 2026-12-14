// Ask OpenRouter a tiny question a few times and print what comes back, so a rate-limited
// free tier is measurable. Nothing is written to disk and the key is never printed.
//
//   OPENROUTER_API_KEY=sk-or-... node test/openrouter-probe.mjs [attempts] [model ...]
//
// It first lists the free models the key can see, then tries each model in turn, waits for the
// Retry-After the provider sends, and prints the status, the time, and the first words of a reply.

const key = process.env.OPENROUTER_API_KEY || '';
const attempts = Math.max(1, Number(process.argv[2]) || 3);
const wanted = process.argv.slice(3);
const models = wanted.length ? wanted : ['openrouter/free', 'openrouter/auto'];

if (!key) {
  console.error('Set OPENROUTER_API_KEY first, then run again.');
  process.exit(1);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function freeModels() {
  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', { headers: { Authorization: 'Bearer ' + key } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.data || [])
      .filter((m) => String(m.id).endsWith(':free') || (m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0))
      .map((m) => m.id)
      .slice(0, 40);
  } catch (error) {
    return [];
  }
}

async function once(model) {
  const started = Date.now();
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with the single word READY.' }], max_tokens: 12 })
    });
    const text = await res.text();
    let said = text;
    try {
      const json = JSON.parse(text);
      said = (json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) ||
        (json.error && (json.error.message || json.error)) || text;
    } catch (error) { /* keep the raw text */ }
    return {
      status: res.status,
      ms: Date.now() - started,
      retryAfter: Number(res.headers.get('retry-after') || 0),
      said: String(said).replace(/\s+/g, ' ').trim().slice(0, 120)
    };
  } catch (error) {
    return { status: 0, ms: Date.now() - started, retryAfter: 0, said: 'network: ' + (error.message || error) };
  }
}

(async () => {
  const free = await freeModels();
  console.log(free.length ? 'free models this key can see: ' + free.join(', ') : 'free model list unavailable');
  console.log('');
  let replies = 0;
  for (const model of models) {
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      const result = await once(model);
      if (result.status === 200) replies += 1;
      console.log(
        model + '  try ' + attempt + '  ' + (result.status || 'ERR') + '  ' + result.ms + 'ms' +
        (result.retryAfter ? '  retry-after ' + result.retryAfter + 's' : '') +
        '  ' + result.said
      );
      if (result.status === 429 && result.retryAfter) await wait(Math.min(60, result.retryAfter) * 1000);
      else if (result.status !== 200) await wait(3000);
    }
  }
  console.log('');
  console.log(replies + ' of ' + (models.length * attempts) + ' calls answered with a reply.');
})();
