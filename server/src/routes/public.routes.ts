import { Router } from 'express'
import { aiLimiter, orderLimiter, uploadLimiter } from '../config/rate-limit'
import * as ai from '../controllers/ai.controller'
import * as pub from '../controllers/public.controller'
import * as reviews from '../controllers/reviews.controller'
import * as seo from '../controllers/seo.controller'
import { asyncHandler } from '../lib/http'
import { imageUpload } from '../middleware/upload'

export const publicRouter = Router()

publicRouter.get('/products', asyncHandler(pub.listProducts))
publicRouter.get('/products/:slug', asyncHandler(pub.getProduct))
publicRouter.get('/settings', asyncHandler(pub.getSettings))
publicRouter.get('/custom/options', asyncHandler(pub.customOptions))
publicRouter.get('/reviews', asyncHandler(reviews.listReviews))
publicRouter.get('/sitemap.xml', asyncHandler(seo.sitemap))

publicRouter.post('/ai/recommendations', aiLimiter, asyncHandler(ai.recommendations))

publicRouter.post('/uploads/references', uploadLimiter, imageUpload(3).array('files', 3), asyncHandler(pub.uploadReferences))
publicRouter.post('/orders', orderLimiter, asyncHandler(pub.createOrder))
publicRouter.get('/orders/:code', asyncHandler(pub.orderSummary))
publicRouter.post('/orders/:code/check', asyncHandler(pub.checkOrder))
publicRouter.post('/orders/:code/review', orderLimiter, asyncHandler(reviews.createReview))
publicRouter.post('/orders/:code/proofs', uploadLimiter, imageUpload(1).single('file'), asyncHandler(pub.uploadProof))
