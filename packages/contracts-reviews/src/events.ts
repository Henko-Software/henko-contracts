import { z } from 'zod'

import {
	localIdSchema,
	reviewAspectsSchema,
	reviewIdSchema,
	reviewSourceSchema,
	starsSchema
} from './shared.js'

/**
 * Eventos de `reviews` (stream `REVIEWS`, por el outbox, con el id en
 * `Nats-Msg-Id`). Sin el comentario ni el contacto del cliente: quien
 * necesite más lo pide por la API, con permiso.
 */
export const REVIEWS_EVENTS = {
	reviewCreated: 'reviews.review.created.v1',
	reviewHidden: 'reviews.review.hidden.v1',
	reviewUnhidden: 'reviews.review.unhidden.v1'
} as const

/**
 * `reviews.review.created.v1` — entró una review. Si es verificada (QR del
 * ticket) trae la venta y quién la cobró: con eso `loyalty` da puntos al
 * cajero. `lowRating`: 2 estrellas o menos (dispara el aviso al local).
 */
export const reviewCreatedEventSchema = z.object({
	reviewId: reviewIdSchema,
	localId: localIdSchema,
	stars: starsSchema,
	aspects: reviewAspectsSchema,
	source: reviewSourceSchema,
	verified: z.boolean(),
	/** La venta de `pos` (sólo verificada). */
	saleId: z.uuid().nullable(),
	/** Usuario de identity que cobró la venta (sólo verificada). */
	cashierUserId: z.string().nullable(),
	lowRating: z.boolean(),
	createdAt: z.iso.datetime()
})
export type ReviewCreatedEvent = z.infer<typeof reviewCreatedEventSchema>

/**
 * `reviews.review.hidden.v1` · `reviews.review.unhidden.v1` — moderación.
 * Quien haya dado algo por esa review (puntos) decide si lo revierte.
 */
export const reviewVisibilityEventSchema = z.object({
	reviewId: reviewIdSchema,
	localId: localIdSchema,
	verified: z.boolean(),
	saleId: z.uuid().nullable(),
	cashierUserId: z.string().nullable(),
	at: z.iso.datetime()
})
export type ReviewVisibilityEvent = z.infer<typeof reviewVisibilityEventSchema>
