import { z } from 'zod'

import {
	articleIdSchema,
	centsSchema,
	isoDateSchema,
	paymentMethodSchema,
	posIdSchema,
	posOperatorSchema,
	posVatRateSchema
} from './shared.js'

/**
 * La cola de la caja: cada escritura es un comando con UUIDv7 propio,
 * idempotente (si llega dos veces cuenta una). Lleva la fecha del dispositivo
 * y el servidor le agrega la suya. Se suben por lote, en el orden en que se
 * hicieron; un rechazo no frena al resto.
 */

const baseCommand = {
	/** UUIDv7 del comando, generado en la caja. Clave de idempotencia. */
	id: posIdSchema,
	/** Cuándo se hizo, con el reloj de la caja. */
	deviceAt: z.iso.datetime(),
	operator: posOperatorSchema
}

export const shiftOpenCommandSchema = z.object({
	...baseCommand,
	type: z.literal('shift.open'),
	shiftId: posIdSchema,
	openingCashCents: centsSchema
})

export const shiftCloseCommandSchema = z.object({
	...baseCommand,
	type: z.literal('shift.close'),
	shiftId: posIdSchema,
	/** El efectivo contado al cerrar. */
	countedCashCents: centsSchema
})

export const CASH_MOVEMENT_KINDS = ['in', 'out'] as const

export const cashMovementCommandSchema = z.object({
	...baseCommand,
	type: z.literal('cash.movement'),
	movementId: posIdSchema,
	shiftId: posIdSchema,
	kind: z.enum(CASH_MOVEMENT_KINDS),
	amountCents: centsSchema.positive(),
	reason: z.string().trim().min(1).max(200)
})

export const saleLineSchema = z.object({
	articleId: articleIdSchema,
	name: z.string().min(1).max(200),
	quantity: z.number().positive().max(9999),
	/** Precio sin IVA unitario, en centavos (con fracción, como lo da catalog). */
	netCents: z.number().min(0),
	/** Precio con IVA unitario: lo cobrado. */
	grossCents: centsSchema,
	vatRate: posVatRateSchema
})
export type SaleLine = z.infer<typeof saleLineSchema>

/**
 * Cómo salió el comprobante:
 * - `caea`: sin conexión, con el CAEA guardado y el número del punto de venta
 *   de la caja. Lo que se imprimió es el comprobante.
 * - `cae`: con conexión, lo autoriza el servidor al sincronizar.
 * - `none`: no se pudo emitir (sin CAEA vigente); el ticket dice que falta, y
 *   el servidor pide el CAE al recibirla.
 */
export const saleFiscalSchema = z.discriminatedUnion('mode', [
	z.object({
		mode: z.literal('caea'),
		caea: z.string().regex(/^\d{14}$/),
		pointOfSale: z.number().int().min(1).max(99998),
		voucherType: z.number().int().min(1),
		number: z.number().int().min(1).max(99999999),
		/** Vencimiento del CAEA que tenía la caja. */
		reportDeadline: isoDateSchema
	}),
	z.object({ mode: z.literal('cae') }),
	z.object({
		mode: z.literal('none'),
		reason: z.enum(['caea_unavailable', 'caea_expired'])
	})
])
export type SaleFiscal = z.infer<typeof saleFiscalSchema>

/**
 * Los puntos del cliente en la venta (henko-loyalty). Sin conexión alcanza
 * con el teléfono: los puntos se acreditan al subir la venta. El canje
 * (`redemptionId`) sólo se hace con conexión y baja el total en
 * `discountCents` (con IVA), que a fiscal va prorrateado en los renglones.
 */
export const saleLoyaltySchema = z.object({
	memberId: posIdSchema.nullable().default(null),
	phone: z.string().trim().max(30).nullable().default(null),
	redemptionId: posIdSchema.nullable().default(null),
	discountCents: centsSchema.default(0)
})
export type SaleLoyalty = z.infer<typeof saleLoyaltySchema>

export const saleRecordCommandSchema = z.object({
	...baseCommand,
	type: z.literal('sale.record'),
	saleId: posIdSchema,
	shiftId: posIdSchema,
	/** Fecha del comprobante (Argentina), tomada del reloj de la caja. */
	date: isoDateSchema,
	lines: z.array(saleLineSchema).min(1).max(200),
	totalCents: centsSchema,
	payment: z.object({
		method: paymentMethodSchema,
		/** Lo que entregó el cliente; el vuelto sale de ahí. */
		tenderedCents: centsSchema
	}),
	/** Con qué versión de la foto se cobró. */
	snapshotVersion: z.string().max(64).nullable(),
	fiscal: saleFiscalSchema,
	/** Socio y canje; `totalCents` ya tiene restado el descuento. */
	loyalty: saleLoyaltySchema.nullable().default(null)
})

export const posCommandSchema = z.discriminatedUnion('type', [
	shiftOpenCommandSchema,
	shiftCloseCommandSchema,
	cashMovementCommandSchema,
	saleRecordCommandSchema
])
export type PosCommand = z.infer<typeof posCommandSchema>
export type PosCommandInput = z.input<typeof posCommandSchema>

/** POST /internal/sync (y el BFF con la misma forma). Hasta 100 por lote. */
export const syncRequestSchema = z.object({
	commands: z.array(posCommandSchema).min(1).max(100)
})
export type SyncRequest = z.infer<typeof syncRequestSchema>

export const COMMAND_RESULT_STATUSES = [
	/** Se aplicó (ahora o en un envío anterior: `duplicate`). */
	'accepted',
	/** No se va a poder aplicar: va a la lista de rechazados, no se reintenta. */
	'rejected',
	/** Falló por algo pasajero: la caja lo reintenta sola. */
	'retry'
] as const

export const REVIEW_REASONS = [
	/** Se cobró un precio distinto del vigente en la fecha de la venta. */
	'price_changed',
	/** No se pudo comparar el precio (el catálogo no contestó o no tiene ese artículo). */
	'price_unverified',
	/** Se subió pasado el plazo para informar a ARCA. */
	'caea_report_deadline',
	/** El reloj de la caja estaba corrido. */
	'clock_drift'
] as const
export const reviewReasonSchema = z.enum(REVIEW_REASONS)
export type ReviewReason = z.infer<typeof reviewReasonSchema>

/** El comprobante de una venta, como quedó en fiscal. */
export const saleVoucherSchema = z.object({
	status: z.enum(['pending', 'authorized', 'contingency', 'rejected']),
	/** `00002-00000123`, si ya tiene número. */
	formattedNumber: z.string().nullable(),
	authorizationCode: z.string().nullable(),
	/** Vencimiento del CAE, o fin de la quincena del CAEA. */
	authorizationDue: isoDateSchema.nullable(),
	qrUrl: z.string().nullable()
})
export type SaleVoucher = z.infer<typeof saleVoucherSchema>

export const commandResultSchema = z.object({
	commandId: posIdSchema,
	status: z.enum(COMMAND_RESULT_STATUSES),
	/** Ya había llegado antes: es la respuesta de esa vez. */
	duplicate: z.boolean().default(false),
	/** Clave de error (`pos.*`) si no se aplicó. */
	code: z.string().nullable().default(null),
	message: z.string().nullable().default(null),
	/** La venta quedó para que alguien la mire. */
	reviewReasons: z.array(reviewReasonSchema).default([]),
	/** Si fue una venta, cómo quedó el comprobante. */
	voucher: saleVoucherSchema.nullable().default(null)
})
export type CommandResult = z.infer<typeof commandResultSchema>

export const syncResponseSchema = z.object({
	results: z.array(commandResultSchema),
	serverAt: z.iso.datetime()
})
export type SyncResponse = z.infer<typeof syncResponseSchema>
