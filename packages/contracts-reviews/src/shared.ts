import { z } from 'zod'

/**
 * Lo común de `reviews`: lo que opinan los clientes de cada local. Ids
 * UUIDv7; instantes ISO en UTC; fechas `YYYY-MM-DD` (hora de Argentina).
 */

export const reviewIdSchema = z.uuid()
export const localIdSchema = z.string().min(1).max(60)
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/** De 1 a 5 estrellas. */
export const starsSchema = z.number().int().min(1).max(5)
export type Stars = z.infer<typeof starsSchema>

/** Lo que se puede calificar aparte, además de las estrellas generales. */
export const REVIEW_ASPECTS = [
	'food',
	'service',
	'wait',
	'cleanliness'
] as const
export const reviewAspectSchema = z.enum(REVIEW_ASPECTS)
export type ReviewAspect = z.infer<typeof reviewAspectSchema>
export const REVIEW_ASPECT_LABELS: Record<ReviewAspect, string> = {
	food: 'Comida',
	service: 'Atención',
	wait: 'Demora',
	cleanliness: 'Limpieza'
}

/** Estrellas por aspecto; los que el cliente no tocó no vienen. */
export const reviewAspectsSchema = z.partialRecord(
	reviewAspectSchema,
	starsSchema
)
export type ReviewAspects = z.infer<typeof reviewAspectsSchema>

/**
 * Un aspecto «flojo» es uno con 2 estrellas o menos: es lo que busca el
 * filtro por aspecto del listado.
 */
export const LOW_ASPECT_MAX_STARS = 2

/**
 * Una review con 2 estrellas o menos avisa al encargado y al franquiciado
 * del local (decisión asumida; se cambia acá).
 */
export const LOW_RATING_MAX_STARS = 2

/**
 * Por dónde entró:
 * - `ticket`: el QR del ticket de la caja. Es **verificada**: hubo una
 *   venta, una sola review por ticket, hasta 30 días después.
 * - `local_qr`: el QR fijo del local (mesa, mostrador). **No verificada**,
 *   con límite por IP y por dispositivo.
 */
export const REVIEW_SOURCES = ['ticket', 'local_qr'] as const
export const reviewSourceSchema = z.enum(REVIEW_SOURCES)
export type ReviewSource = z.infer<typeof reviewSourceSchema>

/** Días que el QR del ticket sirve para opinar (decisión asumida). */
export const TICKET_REVIEW_DAYS = 30

/** Lo que hace el local con una review. */
export const REVIEW_STATUSES = ['new', 'seen', 'resolved'] as const
export const reviewStatusSchema = z.enum(REVIEW_STATUSES)
export type ReviewStatus = z.infer<typeof reviewStatusSchema>
export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
	new: 'Nueva',
	seen: 'Vista',
	resolved: 'Resuelta'
}

/**
 * El token del QR del ticket: `<saleId>.<firma>`. La firma es un HMAC de la
 * venta con la clave de opiniones de la caja (`pos` la deriva por caja y se
 * la da en la sesión), así se imprime también sin conexión. Lo valida `pos`.
 */
export const ticketTokenSchema = z
	.string()
	.regex(
		/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[A-Za-z0-9_-]{22}$/
	)

/** Código del QR fijo de un local (`/opinar/local/<código>`). */
export const pointCodeSchema = z.string().regex(/^[a-z0-9]{10}$/)

/** Contacto que deja el cliente, sólo con su consentimiento. */
export const reviewContactSchema = z.object({
	name: z.string().trim().max(120).nullable(),
	email: z.email().max(200).nullable(),
	phone: z
		.string()
		.trim()
		.regex(/^[0-9+()\s-]{6,30}$/)
		.nullable()
})
export type ReviewContact = z.infer<typeof reviewContactSchema>
