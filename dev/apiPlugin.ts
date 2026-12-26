import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { handlePhoto, handleSession, handleShops } from '../server/handlers.js'
import type { Env } from '../server/session.js'

const ROUTES: Record<string, (req: Request, env: Env) => Promise<Response>> = {
  '/api/session': handleSession,
  '/api/shops': handleShops,
  '/api/photo': handlePhoto,
}

async function toRequest(req: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const headers = new Headers({ 'x-real-ip': req.socket.remoteAddress ?? 'local' })
  for (const name of ['cookie', 'content-type']) {
    const value = req.headers[name]
    if (typeof value === 'string') headers.set(name, value)
  }
  return new Request(new URL(req.url ?? '/', 'http://localhost'), {
    method: req.method,
    headers,
    body: chunks.length > 0 ? Buffer.concat(chunks) : undefined,
  })
}

async function send(res: ServerResponse, reply: Response) {
  res.statusCode = reply.status
  reply.headers.forEach((value, name) => res.setHeader(name, value))
  res.end(Buffer.from(await reply.arrayBuffer()))
}

/** Runs the production API handlers inside `vite dev` and `vite preview`. */
export function apiPlugin(env: Env): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const handler = ROUTES[(req.url ?? '').split('?')[0]]
    if (!handler) return next()
    toRequest(req).then((r) => handler(r, env)).then((reply) => send(res, reply)).catch(next)
  }
  return {
    name: 'coffee-api',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  }
}
