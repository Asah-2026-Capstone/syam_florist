import type { Request, Response } from 'express'
import { parse } from '../lib/errors'
import { ok } from '../lib/http'
import { recommend } from '../services/ai.service'
import { aiQuestionSchema } from '../validators'

// POST /api/ai/recommendations
export async function recommendations(req: Request, res: Response) {
  const { question } = parse(aiQuestionSchema, req.body)
  ok(res, await recommend(question, req.ip ?? 'unknown'))
}
