import { z } from 'zod'

import { localIdSchema, posIdSchema, posOperatorSchema } from './shared.js'

/**
 * El QR del ticket para opinar (`reviews`). El token es `<saleId>.<firma>`:
 * la firma es HMAC-SHA256 de la venta con la clave de opiniones de la caja,
 * en base64url y cortada a 22 caracteres. `pos` la valida.
 */
export const REVIEW_SIGNATURE_LENGTH = 22

/** POST /internal/review-tickets/resolve — sólo el emisor `reviews`. */
export const resolveReviewTicketRequestSchema = z.object({
	token: z.string().min(1).max(100)
})

export const reviewTicketSchema = z.object({
	saleId: posIdSchema,
	localId: localIdSchema,
	deviceId: posIdSchema,
	/** Quien cobró, como estaba al momento de la venta. */
	cashier: posOperatorSchema,
	/** Cuándo se vendió (reloj de la caja). */
	soldAt: z.iso.datetime(),
	voided: z.boolean()
})
export type ReviewTicket = z.infer<typeof reviewTicketSchema>

export const resolveReviewTicketResponseSchema = z.object({
	ticket: reviewTicketSchema
})
