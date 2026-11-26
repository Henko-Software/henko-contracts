import { z } from 'zod'

import {
	articleIdSchema,
	isoDateSchema,
	localIdSchema,
	posIdSchema,
	posOperatorSchema
} from './shared.js'

/**
 * Eventos de `pos` (stream `POS`, por el outbox, con el id en `Nats-Msg-Id`).
 * El stock se descuenta consumiéndolos (`henko-stock`).
 */
export const POS_EVENTS = {
	saleRecorded: 'pos.sale.recorded.v1',
	saleVoided: 'pos.sale.voided.v1',
	shiftClosed: 'pos.shift.closed.v1'
} as const

const movementLineSchema = z.object({
	articleId: articleIdSchema,
	quantity: z.number().positive(),
	/** Neto del renglón (cantidad × precio sin IVA), con el descuento del canje ya prorrateado. */
	netCents: z.number().min(0).optional()
})

/** `pos.sale.recorded.v1` — lo vendido, para que stock lo descuente. */
export const saleRecordedEventSchema = z.object({
	saleId: posIdSchema,
	localId: localIdSchema,
	deviceId: posIdSchema,
	/** La fecha del comprobante (del dispositivo, hora de Argentina). */
	date: isoDateSchema,
	lines: z.array(movementLineSchema).min(1),
	/** Desde 0.2.0: lo que necesitan los puntos (henko-loyalty). */
	deviceAt: z.iso.datetime().optional(),
	operator: posOperatorSchema.optional(),
	totalCents: z.number().int().min(0).optional(),
	/** Neto total, sin IVA y con el descuento del canje. */
	netCents: z.number().min(0).optional(),
	loyalty: z
		.object({
			memberId: posIdSchema.nullable(),
			phone: z.string().nullable(),
			redemptionId: posIdSchema.nullable(),
			discountCents: z.number().int().min(0)
		})
		.nullable()
		.optional()
})
export type SaleRecordedEvent = z.infer<typeof saleRecordedEventSchema>

/** `pos.sale.voided.v1` — stock hace el contra-movimiento. */
export const saleVoidedEventSchema = z.object({
	saleId: posIdSchema,
	localId: localIdSchema,
	date: isoDateSchema
})

/** `pos.shift.closed.v1` */
export const shiftClosedEventSchema = z.object({
	shiftId: posIdSchema,
	deviceId: posIdSchema,
	localId: localIdSchema,
	/** Desde 0.2.0: quién abrió el turno y lo vendido (metas del equipo). */
	openedBy: posOperatorSchema.optional(),
	/** Fecha de cierre (Argentina). */
	date: isoDateSchema.optional(),
	/** Neto vendido en el turno, sin anuladas. */
	netSalesCents: z.number().min(0).optional(),
	salesCount: z.number().int().min(0).optional()
})
