import { z } from 'zod'

/**
 * Lo común de `pos`. Plata en centavos enteros; fechas de comprobante
 * `YYYY-MM-DD` (hora de Argentina); instantes ISO en UTC; ids UUIDv7
 * generados por quien crea el dato (la caja, también sin conexión).
 */

export const posIdSchema = z.uuid()
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const centsSchema = z.number().int().min(0)
export const localIdSchema = z.string().min(1).max(60)
export const articleIdSchema = z.string().min(1).max(60)

/** Alícuota de IVA, con los valores de `fiscal` y `catalog`. */
export const posVatRateSchema = z.enum([
	'general',
	'reduced',
	'increased',
	'not_taxed'
])
export type PosVatRate = z.infer<typeof posVatRateSchema>

/**
 * Tarjeta y QR sólo con conexión (`POS_ONLINE_ONLY_METHODS`): sin red la
 * caja sólo ofrece efectivo.
 */
export const PAYMENT_METHODS = ['cash', 'card', 'qr'] as const
export const paymentMethodSchema = z.enum(PAYMENT_METHODS)
export type PaymentMethod = z.infer<typeof paymentMethodSchema>
export const POS_ONLINE_ONLY_METHODS: readonly PaymentMethod[] = ['card', 'qr']

/** Quién operó la caja, como estaba al momento de hacerlo. */
export const posOperatorSchema = z.object({
	id: z.string().min(1).max(60),
	name: z.string().min(1).max(160),
	role: z.string().min(1).max(40)
})
export type PosOperator = z.infer<typeof posOperatorSchema>
