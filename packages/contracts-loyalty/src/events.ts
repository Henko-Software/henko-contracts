import { z } from 'zod'

import { loyaltyIdSchema } from './common.js'

/**
 * Lo que loyalty consume (consumidores durables de JetStream, idempotentes
 * por `Nats-Msg-Id`): las ventas y anulaciones de la caja, el cierre de
 * turno (metas) y las reviews (puntos del equipo).
 */
export const LOYALTY_INBOUND_EVENTS = [
	'pos.sale.recorded.v1',
	'pos.sale.voided.v1',
	'pos.shift.closed.v1',
	'reviews.review.created.v1'
] as const
export type LoyaltyInboundEvent = (typeof LOYALTY_INBOUND_EVENTS)[number]

/** Eventos de loyalty (stream `LOYALTY`, por el outbox). Sin teléfono ni mail. */
export const LOYALTY_EVENTS = {
	memberCreated: 'loyalty.member.created.v1',
	pointsMoved: 'loyalty.points.moved.v1',
	teamRequestDecided: 'loyalty.team_request.decided.v1'
} as const

/** `loyalty.member.created.v1` */
export const memberCreatedEventSchema = z.object({
	memberId: loyaltyIdSchema,
	localId: z.string().nullable(),
	channel: z.string()
})

/** `loyalty.points.moved.v1`: cada movimiento de la cuenta de un socio. */
export const pointsMovedEventSchema = z.object({
	movementId: loyaltyIdSchema,
	memberId: loyaltyIdSchema,
	kind: z.string(),
	points: z.number().int(),
	localId: z.string().nullable()
})

/** `loyalty.team_request.decided.v1`: para avisarle al empleado. */
export const teamRequestDecidedEventSchema = z.object({
	requestId: loyaltyIdSchema,
	memberId: z.string(),
	userId: z.string().nullable(),
	status: z.string()
})
