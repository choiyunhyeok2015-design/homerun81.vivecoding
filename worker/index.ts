interface Env {
  AI: Ai;
  ASSETS: { fetch(request: Request): Promise<Response> };
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY: string;
  GEMINI_API_KEY?: string;
}

interface ChatMessage { role: 'user' | 'assistant'; content: string }

const corsHeaders = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/chat') {
      if (request.method !== 'POST') return json({ error: 'POST 요청만 지원합니다.' }, 405);
      return handleChat(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

async function handleChat(request: Request, env: Env): Promise<Response> {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return json({ error: 'Google 로그인 후 이용해 주세요.' }, 401);

  // Validate the Supabase access token server-side before using the AI binding.
  const authResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: authorization },
  });
  if (!authResponse.ok) return json({ error: '로그인 세션이 만료되었습니다. 다시 로그인해 주세요.' }, 401);

  let body: { messages?: ChatMessage[]; provider?: string };
  try { body = await request.json() as typeof body; }
  catch { return json({ error: '요청 형식이 올바르지 않습니다.' }, 400); }

  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 24) {
    return json({ error: '대화는 1~24개 메시지까지 보낼 수 있습니다.' }, 400);
  }
  const messages = body.messages.filter((message) =>
    message && (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' && message.content.length > 0 && message.content.length <= 12000,
  );
  if (messages.length !== body.messages.length || messages[messages.length - 1]?.role !== 'user') {
    return json({ error: '메시지 내용이 올바르지 않습니다.' }, 400);
  }

  try {
    if (body.provider === 'gemini') return await askGemini(messages, env);
    const result = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: [
        { role: 'system', content: '당신은 homerun81의 친절한 바이브코딩 파트너입니다. 한국어로 답하고, 사용자의 아이디어를 실행 가능한 코드와 단계로 구체화하세요. 코드 요청에는 언어를 지정한 코드 블록을 사용하며, 위험한 명령이나 외부 시스템 변경은 실행하지 말고 설명과 미리보기만 제공하세요.' },
        ...messages,
      ],
      max_tokens: 1800,
    }) as { response?: string };
    if (!result?.response) return json({ error: 'AI 응답이 비어 있습니다. 잠시 후 다시 시도해 주세요.' }, 502);
    return json({ reply: result.response });
  } catch (error) {
    console.error('AI request failed:', error);
    return json({ error: 'AI 요청에 실패했습니다. Cloudflare AI 설정과 사용량을 확인해 주세요.' }, 502);
  }
}

async function askGemini(messages: ChatMessage[], env: Env): Promise<Response> {
  if (!env.GEMINI_API_KEY) return json({ error: 'Gemini API 키가 아직 설정되지 않았습니다. README의 secret 설정 방법을 확인해 주세요.' }, 503);
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: '당신은 homerun81의 친절한 바이브코딩 파트너입니다. 한국어로 답하고, 사용자의 아이디어를 실행 가능한 코드와 단계로 구체화하세요. 코드 요청에는 언어를 지정한 코드 블록을 사용하세요.' }] },
      contents: messages.map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] })),
      generationConfig: { maxOutputTokens: 1800 },
    }),
  });
  if (!response.ok) {
    console.error('Gemini API returned:', response.status, await response.text());
    return json({ error: 'Gemini 요청에 실패했습니다. API 키와 사용 가능 여부를 확인해 주세요.' }, 502);
  }
  const result = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const reply = result.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('');
  return reply ? json({ reply }) : json({ error: 'Gemini 응답이 비어 있습니다.' }, 502);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}
