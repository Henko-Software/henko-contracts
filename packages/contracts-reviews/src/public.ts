import { z } from 'zod'

import {
	pointCodeSchema,
	reviewAspectsSchema,
	reviewContactSchema,
	reviewIdSchema,
	starsSchema,
	ticketTokenSchema
} from './shared.js'

/**
 * Lo que deja el cliente en la página pública (sin login). El BFF la sirve
 * con límite de pedidos y la pasa a `reviews` como anónimo.
 */
export const submitReviewSchema = z
	.object({
		stars: starsSchema,
		aspects: reviewAspectsSchema.default({}),
		comment: z.string().trim().max(1000).nullable().default(null),
		/** Sólo si quiere que lo contacten; con `consent: true`. */
		contact: reviewContactSchema.nullable().default(null),
		consent: z.boolean().default(false)
	})
	.refine(
		value =>
			value.contact === null ||
			(value.consent &&
				(value.contact.email !== null || value.contact.phone !== null)),
		{
			message:
				'Para dejar un contacto hace falta un mail o un teléfono y aceptar que te escriban.',
			path: ['contact']
		}
	)
export type SubmitReview = z.input<typeof submitReviewSchema>

/**
 * Quién manda una review por el QR fijo, para el límite: el hash de la IP
 * (nunca la IP) y el id de dispositivo de la cookie del BFF.
 */
export const reviewClientSchema = z.object({
	ipHash: z.string().regex(/^[0-9a-f]{64}$/),
	deviceId: z.uuid()
})
export type ReviewClient = z.infer<typeof reviewClientSchema>

/** Cómo está un QR de ticket o de local, para pintar la página. */
export const ENTRY_STATES = [
	/** Se puede opinar. */
	'open',
	/** Ese ticket ya tiene su review. */
	'used',
	/** Pasaron los 30 días del ticket. */
	'expired',
	/** La venta del ticket se anuló. */
	'voided',
	/** El ticket todavía no llegó (la caja no sincronizó): probar más tarde. */
	'pending',
	/** El QR del local está dado de baja. */
	'inactive'
] as const
export const entryStateSchema = z.enum(ENTRY_STATES)
export type EntryState = z.infer<typeof entryStateSchema>

export const publicEntrySchema = z.object({
	state: entryStateSchema,
	/** El nombre del local, como lo ve el cliente. */
	localName: z.string(),
	/** `true` con el QR del ticket. */
	verified: z.boolean()
})
export type PublicEntry = z.infer<typeof publicEntrySchema>

/** POST /internal/public/tickets/resolve */
export const resolveTicketRequestSchema = z.object({ token: ticketTokenSchema })
export const publicEntryResponseSchema = z.object({ entry: publicEntrySchema })

/** POST /internal/public/tickets/reviews */
export const submitTicketReviewRequestSchema = z.object({
	token: ticketTokenSchema,
	review: submitReviewSchema
})

/** GET /internal/public/points/:code */
export const resolvePointParamsSchema = z.object({ code: pointCodeSchema })

/** POST /internal/public/points/:code/reviews */
export const submitPointReviewRequestSchema = z.object({
	review: submitReviewSchema,
	client: reviewClientSchema
})

/** Lo que vuelve al mandar: el id, para el «gracias». */
export const submitReviewResponseSchema = z.object({ id: reviewIdSchema })

// ---------- BFF público (`/api/public/reviews/*`, sin sesión)

/** GET /api/public/reviews/tickets/:token · GET /api/public/reviews/points/:code */
export const bffPublicEntryResponseSchema = publicEntryResponseSchema
/** POST /api/public/reviews/tickets/:token · POST /api/public/reviews/points/:code */
export const bffSubmitReviewBodySchema = submitReviewSchema
export const bffSubmitReviewResponseSchema = submitReviewResponseSchema
