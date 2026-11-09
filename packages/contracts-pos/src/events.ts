import { z } from 'zod'

import {
	articleIdSchema,
	isoDateSchema,
	localIdSchema,
	posIdSchema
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
	quantity: z.number().positive()
})

/** `pos.sale.recorded.v1` — lo vendido, para que stock lo descuente. */
export const saleRecordedEventSchema = z.object({
	saleId: posIdSchema,
	localId: localIdSchema,
	deviceId: posIdSchema,
	/** La fecha del comprobante (del dispositivo, hora de Argentina). */
	date: isoDateSchema,
	lines: z.array(movementLineSchema).min(1)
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
	localId: localIdSchema
})
