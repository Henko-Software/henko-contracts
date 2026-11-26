import { z } from 'zod'

import {
	markReportsSeenRequestSchema,
	myReportsResponseSchema
} from '@henko-software/contracts-console'
import {
	createPointRequestSchema,
	hideReviewRequestSchema,
	listReviewsQuerySchema,
	reviewPointSchema,
	reviewSchema,
	reviewStatsQuerySchema,
	reviewStatsResponseSchema,
	updatePointRequestSchema,
	updateReviewRequestSchema
} from '@henko-software/contracts-reviews'

/**
 * Opiniones de los clientes (`/reviews`), con `reviews`. Todo con el flag
 * `reviews.clientes`; el alcance por local lo decide reviews (un
 * franquiciado ve sólo los suyos). La página pública (`/opinar/...`) usa
 * `/api/public/reviews/*` sin sesión: los schemas están en
 * `@henko-software/contracts-reviews` (`bffPublicEntryResponseSchema`,
 * `bffSubmitReviewBodySchema`).
 */

/** Una review como la usa el front: quién ocultó, con su nombre. */
export const bffReviewSchema = reviewSchema.omit({ hidden: true }).extend({
	hidden: z
		.object({
			reason: z.string(),
			at: z.iso.datetime(),
			/** Vacío si fue un superadmin y quien mira no lo es. */
			byName: z.string()
		})
		.nullable()
})
export type BffReview = z.infer<typeof bffReviewSchema>

export const bffReviewHistoryEntrySchema = z.object({
	id: z.string(),
	at: z.iso.datetime(),
	actionLabel: z.string(),
	detail: z.string().nullable(),
	/** Vacío si fue un superadmin y quien mira no lo es. */
	user: z.string()
})

/** GET /api/reviews?… (Y entre filtros, O dentro de uno) */
export const bffListReviewsQuerySchema = listReviewsQuerySchema
export const bffListReviewsResponseSchema = z.object({
	reviews: z.array(bffReviewSchema),
	total: z.number().int().min(0),
	nextCursor: z.string().nullable()
})
/** GET /api/reviews/:id */
export const bffReviewDetailResponseSchema = z.object({
	review: bffReviewSchema,
	history: z.array(bffReviewHistoryEntrySchema)
})
/** PATCH /api/reviews/:id · POST /api/reviews/:id/hide · …/unhide */
export const bffReviewResponseSchema = z.object({ review: bffReviewSchema })
export const bffUpdateReviewBodySchema = updateReviewRequestSchema
export const bffHideReviewBodySchema = hideReviewRequestSchema

/** GET /api/reviews/stats */
export const bffReviewStatsQuerySchema = reviewStatsQuerySchema
export const bffReviewStatsResponseSchema = reviewStatsResponseSchema

/** GET /api/reviews/alerts — el aviso de la app (2 estrellas o menos, «Nueva»). */
export const bffReviewAlertsResponseSchema = z.object({
	count: z.number().int().min(0),
	latest: z.array(bffReviewSchema).max(5)
})

/** GET|POST /api/reviews/points · PATCH /api/reviews/points/:id · POST …/regenerate */
export const bffReviewPointSchema = reviewPointSchema
export const bffListReviewPointsResponseSchema = z.object({
	points: z.array(reviewPointSchema)
})
export const bffReviewPointResponseSchema = z.object({
	point: reviewPointSchema
})
export const bffCreateReviewPointBodySchema = createPointRequestSchema
export const bffUpdateReviewPointBodySchema = updatePointRequestSchema

/**
 * «Mis reportes»: GET /api/feedback/mine (estado y respuesta de lo que
 * mandó la persona) y POST /api/feedback/mine/seen (204).
 */
export const bffMyReportsResponseSchema = myReportsResponseSchema
export const bffMarkReportsSeenBodySchema = markReportsSeenRequestSchema
