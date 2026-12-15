// Example server for "Language model: My own server". Needs Node.js 18+, no packages.
//
// The app sends   POST /chat  {"messages": [{"role": "system" | "user" | "assistant", "content": "..."}]}
// and expects     {"text": "the answer"}
//
// This one passes the conversation to any service with an OpenAI-compatible API, so the API key stays on the server:
//   LLM_URL=https://api.example.com/v1/chat/completions LLM_KEY=... LLM_MODEL=... node server/server.mjs
// Before production: put it behind https and check that the caller is a signed-in user of your app.
import { createServer } from 'node:http';

const { LLM_URL, LLM_KEY, LLM_MODEL, PORT = '8787' } = process.env;
const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Content-Type': 'application/json' };

createServer(async (request, response) => {
  const reply = (status, body) => { response.writeHead(status, headers); response.end(JSON.stringify(body)); };
  if (request.method === 'OPTIONS') return reply(200, {});
  if (request.method !== 'POST' || request.url !== '/chat') return reply(404, { error: 'POST /chat' });
  try {
    let body = '';
    for await (const piece of request) {
      body += piece;
      if (body.length > 200_000) return reply(413, { error: 'too long' });
    }
    const { messages } = JSON.parse(body);
    const answer = await fetch(LLM_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${LLM_KEY}` },
      body: JSON.stringify({ model: LLM_MODEL, messages }),
    });
    if (!answer.ok) throw new Error(`The language model answered with error ${answer.status}`);
    reply(200, { text: (await answer.json()).choices[0].message.content });
  } catch (error) {
    console.error(error);
    reply(502, { error: 'The language model did not answer' });
  }
}).listen(Number(PORT), () => console.log(`http://localhost:${PORT}/chat`));
