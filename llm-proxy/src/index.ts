type Env = { AI: any; PROXY_KEY?: string }

const DEFAULT_MODEL = '@cf/deepseek-ai/deepseek-v4.1-flash-1017'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('method not allowed', { status: 405 })
    }
    if (env.PROXY_KEY && request.headers.get('authorization') !== `Bearer ${env.PROXY_KEY}`) {
      return new Response('unauthorized', { status: 401 })
    }

    try {
      const body: any = await request.json()
      const model = String(body?.model || DEFAULT_MODEL)
      const messages = Array.isArray(body?.messages) ? body.messages : []
      if (!messages.length) {
        return new Response(JSON.stringify({ error: 'messages kosong' }), { status: 400 })
      }

      const result: any = await env.AI.run(model, {
        messages,
        max_tokens: Math.min(1024, Math.max(64, Number(body?.max_tokens) || 512)),
        temperature: Math.min(1, Math.max(0, Number(body?.temperature ?? 0.3))),
      })

      const content = typeof result?.response === 'string'
        ? result.response
        : typeof result?.result === 'string'
          ? result.result
          : typeof result?.choices?.[0]?.message?.content === 'string'
            ? result.choices[0].message.content
            : JSON.stringify(result)

      return new Response(JSON.stringify({
        id: `vd-${Date.now().toString(36)}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model,
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
      }), { headers: { 'content-type': 'application/json' } })
    } catch (error: any) {
      return new Response(JSON.stringify({ error: String(error?.message || error) }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }
  },
}
