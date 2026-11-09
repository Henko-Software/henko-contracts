import { z } from 'zod'

import { reviewReasonSchema, saleVoucherSchema } from './commands.js'
import {
	centsSchema,
	localIdSchema,
	paymentMethodSchema,
	posIdSchema
} from './shared.js'

/** Una venta guardada, tal como la ve quien revisa (con conexión). */
export const posSaleSchema = z.object({
	id: posIdSchema,
	deviceId: posIdSchema,
	localId: localIdSchema,
	shiftId: posIdSchema,
	deviceAt: z.iso.datetime(),
	serverAt: z.iso.datetime(),
	totalCents: centsSchema,
	method: paymentMethodSchema,
	reviewReasons: z.array(reviewReasonSchema),
	reviewedAt: z.iso.datetime().nullable(),
	voidedAt: z.iso.datetime().nullable(),
	voucher: saleVoucherSchema
})
export type PosSale = z.infer<typeof posSaleSchema>

/** POST /internal/sales/review — lo que quedó marcado para revisar en el local. */
export const reviewListRequestSchema = z.object({ localId: localIdSchema })
export const reviewListResponseSchema = z.object({
	sales: z.array(posSaleSchema)
})

/** POST /internal/sales/:id/void — anular: sólo con conexión. */
export const voidSaleRequestSchema = z.object({
	reason: z.string().trim().min(1).max(200)
})
