import { handleShops } from '../server/handlers.js'

export const POST = (req: Request) => handleShops(req, process.env)
