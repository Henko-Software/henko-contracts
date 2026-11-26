import { z } from 'zod'

import { booleanParam, listParam } from '@henko-software/contracts-common'

import {
	isoDateSchema,
	localIdSchema,
	reviewAspectSchema,
	reviewAspectsSchema,
	reviewContactSchema,
	reviewIdSchema,
	reviewSourceSchema,
	reviewStatusSchema,
	starsSchema
} from './shared.js'

/**
 * Quién hizo algo en el back-office. Si fue un superadmin y quien mira no
 * lo es, viene `hidden: true` y sin id ni rol: el dato queda, lo que se
 * esconde es quién. El nombre lo pone el BFF.
 */
export const reviewActorSchema = z.object({
	origin: z.enum(['person', 'automatic']),
	id: z.string().nullable(),
	role: z.string().nullable(),
	hidden: z.boolean()
})
export type ReviewActor = z.infer<typeof reviewActorSchema>

/** La review como la ve el back-office. */
export const reviewSchema = z.object({
	id: reviewIdSchema,
	localId: localIdSchema,
	/** El nombre del local cuando entró (del QR o de la venta). */
	localName: z.string(),
	source: reviewSourceSchema,
	verified: z.boolean(),
	/** La venta del ticket, si es verificada. */
	saleId: z.uuid().nullable(),
	/** Quién cobró esa venta (usuario de identity), si es verificada. */
	cashier: z.object({ id: z.string(), name: z.string() }).nullable(),
	/** Cuándo fue la venta (verificada). */
	soldAt: z.iso.datetime().nullable(),
	stars: starsSchema,
	aspects: reviewAspectsSchema,
	comment: z.string().nullable(),
	/** Sólo si dejó contacto y aceptó que le escriban. */
	contact: reviewContactSchema.nullable(),
	status: reviewStatusSchema,
	/** Nota interna del local (no la ve el cliente). */
	internalNote: z.string().nullable(),
	/** Oculta por moderación: no cuenta en promedios ni aparece sin el filtro. */
	hidden: z
		.object({
			reason: z.string(),
			at: z.iso.datetime(),
			by: reviewActorSchema
		})
		.nullable(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime()
})
export type Review = z.infer<typeof reviewSchema>

/** Entrada del historial de una review (estado, nota, moderación). */
export const reviewHistoryEntrySchema = z.object({
	id: z.uuid(),
	at: z.iso.datetime(),
	/** Clave del catálogo de auditoría (`reviews.review.status_changed`). */
	action: z.string(),
	actionLabel: z.string(),
	/** «Nueva → Resuelta», «Motivo: insultos». */
	detail: z.string().nullable(),
	actor: reviewActorSchema
})
export type ReviewHistoryEntry = z.infer<typeof reviewHistoryEntrySchema>

/** Visibles, ocultas por moderación o las dos. */
export const VISIBILITY_FILTERS = ['visible', 'hidden'] as const

/**
 * GET /internal/reviews — Y entre filtros, O dentro de uno. Período por
 * fecha de la review (Argentina). Sin `visibility`, sólo las visibles.
 */
export const listReviewsQuerySchema = z.object({
	localIds: listParam(localIdSchema),
	stars: listParam(z.coerce.number().pipe(starsSchema)),
	/** Con ese aspecto flojo (2 estrellas o menos). */
	aspects: listParam(reviewAspectSchema),
	verified: listParam(booleanParam),
	statuses: listParam(reviewStatusSchema),
	visibility: listParam(z.enum(VISIBILITY_FILTERS)),
	from: isoDateSchema.optional(),
	to: isoDateSchema.optional(),
	/** Busca en el comentario y en la nota interna. */
	q: z.string().trim().max(100).optional(),
	cursor: z.string().max(200).optional(),
	limit: z.coerce.number().int().min(1).max(100).default(50)
})
export type ListReviewsQuery = z.output<typeof listReviewsQuerySchema>
export type ListReviewsQueryInput = z.input<typeof listReviewsQuerySchema>

export const listReviewsResponseSchema = z.object({
	reviews: z.array(reviewSchema),
	/** Cuántas cumplen los filtros (todas las páginas). */
	total: z.number().int().min(0),
	nextCursor: z.string().nullable()
})

/** GET /internal/reviews/:id */
export const reviewDetailResponseSchema = z.object({
	review: reviewSchema,
	history: z.array(reviewHistoryEntrySchema)
})
export const reviewResponseSchema = z.object({ review: reviewSchema })

/** PATCH /internal/reviews/:id — estado y/o nota interna. */
export const updateReviewRequestSchema = z
	.object({
		status: reviewStatusSchema.optional(),
		internalNote: z.string().trim().max(2000).nullable().optional()
	})
	.refine(
		value => value.status !== undefined || value.internalNote !== undefined,
		{ message: 'Mandá el estado o la nota.' }
	)
export type UpdateReviewRequest = z.infer<typeof updateReviewRequestSchema>

/** POST /internal/reviews/:id/hide — ocultar con motivo (nunca se borra). */
export const hideReviewRequestSchema = z.object({
	reason: z.string().trim().min(3).max(300)
})
/** POST /internal/reviews/:id/unhide — volver a mostrarla (204 → la review). */

// ---------- Promedio y tendencia por local

/** Un tramo de la tendencia: una semana (lunes) con su promedio. */
export const trendPointSchema = z.object({
	weekStart: isoDateSchema,
	count: z.number().int().min(0),
	/** `null` si esa semana no hubo reviews. */
	average: z.number().min(1).max(5).nullable()
})

export const localStatsSchema = z.object({
	localId: localIdSchema,
	localName: z.string(),
	count: z.number().int().min(0),
	verifiedCount: z.number().int().min(0),
	average: z.number().min(1).max(5).nullable(),
	/** El promedio del período anterior del mismo largo, para la flecha. */
	previousAverage: z.number().min(1).max(5).nullable(),
	/** Cuántas con 2 estrellas o menos. */
	lowCount: z.number().int().min(0),
	/** Las que todavía están «Nueva». */
	newCount: z.number().int().min(0),
	/** Cuántas de 1, 2, 3, 4 y 5 estrellas. */
	distribution: z.tuple([
		z.number().int(),
		z.number().int(),
		z.number().int(),
		z.number().int(),
		z.number().int()
	]),
	aspects: z.partialRecord(
		reviewAspectSchema,
		z.object({ count: z.number().int(), average: z.number() })
	),
	trend: z.array(trendPointSchema)
})
export type LocalStats = z.infer<typeof localStatsSchema>

/**
 * GET /internal/reviews/stats — por local, del período (por defecto, las
 * últimas 8 semanas); sólo las visibles.
 */
export const reviewStatsQuerySchema = z.object({
	localIds: listParam(localIdSchema),
	from: isoDateSchema.optional(),
	to: isoDateSchema.optional()
})
export const reviewStatsResponseSchema = z.object({
	from: isoDateSchema,
	to: isoDateSchema,
	locals: z.array(localStatsSchema)
})

/**
 * GET /internal/reviews/alerts — el aviso del encargado y el franquiciado:
 * las de 2 estrellas o menos que siguen «Nueva», de sus locales.
 */
export const reviewAlertsResponseSchema = z.object({
	count: z.number().int().min(0),
	latest: z.array(reviewSchema).max(5)
})
