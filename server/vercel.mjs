import { createAiHandler } from './generated/openai.mjs'

const handler = createAiHandler(
  process.env.OPENAI_API_KEY,
  process.env.OPENAI_MODEL || 'gpt-4.1-mini',
)

export function vercelAiRoute(path) {
  return async function route(req, res) {
    req.url = path
    return handler(req, res, () => {
      res.writeHead(404)
      res.end()
    })
  }
}
