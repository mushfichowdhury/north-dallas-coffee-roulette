import { handleSession } from '../server/handlers.js'

export const GET = (req: Request) => handleSession(req, process.env)
export const POST = GET
