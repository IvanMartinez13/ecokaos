import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { openAiDecisions } from '../server/openai.mjs'

test('OpenAI endpoint validates and returns a structured decision', async () => {
  const originalFetch = globalThis.fetch
  let sent: Record<string, any> | undefined
  globalThis.fetch = async (_url, options) => {
    sent = JSON.parse(String(options?.body))
    return new Response(
      JSON.stringify({
        output: [
          {
            content: [
              {
                type: 'output_text',
                text: JSON.stringify({ decisionId: 'redesign', reason: 'Reduce riesgos.' }),
              },
            ],
          },
        ],
      }),
      { status: 200 },
    )
  }
  try {
    let handler: any
    const plugin = openAiDecisions('test-key', 'test-model')
    ;(plugin.configureServer as any)({
      middlewares: {
        use: (fn: unknown) => {
          handler = fn
        },
      },
    })
    const body = JSON.stringify({
      characterId: 'rump',
      missionId: 'rump-1',
      stats: { economy: 83, environment: 39, legal: 43, reputation: 74, wellbeing: 52 },
      history: [],
    })
    const req = Object.assign(Readable.from([body]), {
      url: '/api/ai/decision',
      method: 'POST',
      headers: {
        origin: 'http://127.0.0.1:5173',
        host: '127.0.0.1:5173',
        'content-type': 'application/json',
      },
    })
    let status = 0
    let response = ''
    await handler(
      req,
      {
        writeHead: (code: number) => {
          status = code
        },
        end: (data: string) => {
          response = data
        },
      },
      () => assert.fail('Unexpected next'),
    )
    assert.equal(status, 200)
    assert.deepEqual(JSON.parse(response), { decisionId: 'redesign', reason: 'Reduce riesgos.' })
    assert.equal(sent?.model, 'test-model')
    assert.equal(sent?.text.format.type, 'json_schema')
    assert.deepEqual(sent?.text.format.schema.properties.decisionId.enum, ['approve', 'redesign', 'reject'])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('director accepts exactly three valid alternatives and rejects malformed output or an API failure', async () => {
  const originalFetch = globalThis.fetch
  let mode = 'valid'
  globalThis.fetch = async () => {
    if (mode === 'fail') return new Response('', { status: 429 })
    const alternatives = ['approve', 'redesign', 'reject'].map((id) => ({
      id,
      title: 'Alternativa ' + id,
      narrative: 'Relato contextualizado.',
    }))
    if (mode === 'invalid') alternatives.pop()
    return new Response(
      JSON.stringify({
        output: [
          {
            content: [
              {
                type: 'output_text',
                text: JSON.stringify({
                  title: 'Nueva misión',
                  context: 'Bahía Verde debe decidir.',
                  alternatives,
                }),
              },
            ],
          },
        ],
      }),
    )
  }
  try {
    let handler: any
    const plugin = openAiDecisions('test-key', 'test-model')
    ;(plugin.configureServer as any)({
      middlewares: {
        use: (fn: unknown) => {
          handler = fn
        },
      },
    })
    async function call() {
      const body = JSON.stringify({
        kind: 'mission',
        characterId: 'rump',
        missionId: 'rump-1',
        stats: { economy: 83, environment: 39, legal: 43, reputation: 74, wellbeing: 52 },
        history: [],
        investigations: [],
      })
      const req = Object.assign(Readable.from([body]), {
        url: '/api/ai/director',
        method: 'POST',
        headers: {
          origin: 'http://127.0.0.1:5173',
          host: '127.0.0.1:5173',
          'content-type': 'application/json',
        },
      })
      let status = 0
      let response = ''
      await handler(
        req,
        {
          writeHead: (code: number) => {
            status = code
          },
          end: (data: string) => {
            response = data
          },
        },
        () => assert.fail('Unexpected next'),
      )
      return { status, response: JSON.parse(response) }
    }
    assert.equal((await call()).status, 200)
    mode = 'invalid'
    assert.equal((await call()).status, 502)
    mode = 'fail'
    assert.equal((await call()).status, 502)
    mode = 'valid'
    assert.equal((await call()).status, 200)
  } finally {
    globalThis.fetch = originalFetch
  }
})
