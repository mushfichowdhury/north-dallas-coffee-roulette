import { handlePhoto } from '../server/handlers.js'

export const GET = (req: Request) => handlePhoto(req, process.env)
