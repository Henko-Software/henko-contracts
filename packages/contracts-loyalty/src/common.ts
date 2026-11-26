import { z } from 'zod'

/**
 * Lo común de loyalty. Puntos en enteros; plata en centavos; fechas
 * `YYYY-MM-DD` (hora de Argentina); instantes ISO en UTC; ids UUIDv7
 * generados por quien crea el dato (con el mismo id, no se duplica).
 */

export const loyaltyIdSchema = z.uuid()
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const centsSchema = z.number().int().min(0)
export const localIdSchema = z.string().trim().min(1).max(80)
export const articleIdSchema = z.string().trim().min(1).max(60)
/** Puntos de un movimiento: con signo, nunca cero. */
export const pointsSchema = z
	.number()
	.int()
	.refine(points => points !== 0, 'No puede ser cero')
	.refine(points => Math.abs(points) <= 10_000_000, 'Demasiados puntos')

/**
 * El teléfono como se guarda: sólo dígitos, sin 0 ni 15 ni +54 9 adelante
 * (código de área + número, 10 dígitos en Argentina). Es la clave del socio
 * en la instancia: «11 4567-8901», «+54 9 11 4567 8901» y «011 4567-8901»
 * son el mismo.
 */
export const normalizePhone = (raw: string): string => {
	let digits = raw.replace(/\D/g, '')
	if (digits.startsWith('00')) digits = digits.slice(2)
	if (digits.startsWith('54') && digits.length >= 12) digits = digits.slice(2)
	if (digits.startsWith('9') && digits.length === 11) digits = digits.slice(1)
	if (digits.startsWith('0')) digits = digits.slice(1)
	return digits
}

/** Entra como lo escriba la persona; sale normalizado (8 a 13 dígitos). */
export const phoneSchema = z
	.string()
	.trim()
	.max(30)
	.transform(normalizePhone)
	.pipe(
		z.string().regex(/^\d{8,13}$/, 'Teléfono con código de área, sólo números')
	)

/**
 * Quién hizo algo. Si lo hizo un superadmin y quien mira no lo es, viene
 * `hidden: true` y sin id ni rol: el dato queda, lo que se esconde es quién.
 */
export const actorRefSchema = z.object({
	origin: z.enum(['person', 'automatic']),
	id: z.string().nullable(),
	role: z.string().nullable(),
	label: z.string().nullable(),
	hidden: z.boolean()
})
export type ActorRef = z.infer<typeof actorRefSchema>

export const RECORD_STATUSES = ['active', 'archived'] as const
export const recordStatusSchema = z.enum(RECORD_STATUSES)
export type RecordStatus = z.infer<typeof recordStatusSchema>

/** Un período `[from, to]` en fechas de Argentina, ambos incluidos. */
export const periodQuerySchema = z.object({
	from: isoDateSchema.optional(),
	to: isoDateSchema.optional()
})
