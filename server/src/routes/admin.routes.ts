import { Router } from 'express'
import { loginLimiter } from '../config/rate-limit'
import * as orders from '../controllers/admin-orders.controller'
import * as products from '../controllers/admin-products.controller'
import * as auth from '../controllers/auth.controller'
import * as reports from '../controllers/reports.controller'
import * as reviews from '../controllers/reviews.controller'
import * as staff from '../controllers/staff.controller'
import { asyncHandler } from '../lib/http'
import { requireAdmin, requireSuperadmin } from '../middleware/auth'
import { imageUpload } from '../middleware/upload'

export const adminRouter = Router()

// Login terbuka (dengan rate limit); semua endpoint lain wajib sesi admin
adminRouter.post('/auth/login', loginLimiter, asyncHandler(auth.login))
adminRouter.use(requireAdmin)
adminRouter.post('/auth/logout', asyncHandler(auth.logout))
adminRouter.get('/auth/me', asyncHandler(auth.me))

adminRouter.get('/dashboard', asyncHandler(orders.dashboard))
adminRouter.get('/orders', asyncHandler(orders.listOrders))
adminRouter.get('/orders/:id', asyncHandler(orders.getOrder))
adminRouter.patch('/orders/:id/payment-status', asyncHandler(orders.updatePaymentStatus))
adminRouter.patch('/orders/:id/order-status', asyncHandler(orders.updateOrderStatus))
adminRouter.patch('/orders/:id/custom-price', asyncHandler(orders.updateCustomPrice))
adminRouter.patch('/orders/:id/shipping-fee', asyncHandler(orders.updateShippingFee))
adminRouter.patch('/orders/:id/note', asyncHandler(orders.updateNote))
adminRouter.post('/orders/:id/resend-wa', asyncHandler(orders.resendWhatsapp))
adminRouter.delete('/orders/:id', requireSuperadmin, asyncHandler(orders.deleteOrder))
adminRouter.post('/transactions', asyncHandler(orders.createTransaction))

const productImages = imageUpload(6).array('images', 6)
adminRouter.get('/products', asyncHandler(products.listProducts))
adminRouter.get('/products/:id', asyncHandler(products.getProduct))
adminRouter.post('/products', productImages, asyncHandler(products.createProduct))
adminRouter.put('/products/:id', productImages, asyncHandler(products.updateProduct))
adminRouter.patch('/products/:id/availability', asyncHandler(products.setAvailability))
adminRouter.patch('/products/:id/publish', asyncHandler(products.setPublished))
adminRouter.delete('/products/:id', asyncHandler(products.deleteProduct))

adminRouter.get('/reviews', asyncHandler(reviews.adminListReviews))
adminRouter.patch('/reviews/:id/publish', asyncHandler(reviews.setReviewPublished))
adminRouter.delete('/reviews/:id', asyncHandler(reviews.deleteReview))

adminRouter.get('/reports/summary', asyncHandler(reports.summary))
adminRouter.get('/reports/export', asyncHandler(reports.exportCsv))

// Kelola akun staf: khusus Superadmin
adminRouter.get('/staff', requireSuperadmin, asyncHandler(staff.listStaff))
adminRouter.post('/staff', requireSuperadmin, asyncHandler(staff.createStaff))
adminRouter.patch('/staff/:id', requireSuperadmin, asyncHandler(staff.updateStaff))
adminRouter.patch('/staff/:id/password', requireSuperadmin, asyncHandler(staff.resetStaffPassword))
adminRouter.delete('/staff/:id', requireSuperadmin, asyncHandler(staff.deleteStaff))
