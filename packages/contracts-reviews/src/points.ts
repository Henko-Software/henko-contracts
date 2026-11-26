import { z } from 'zod'

import { localIdSchema, pointCodeSchema } from './shared.js'

/**
 * El QR fijo de cada local (mesa, mostrador, puerta): lleva a
 * `/opinar/local/<código>`. Uno por local; se puede regenerar (el código
 * viejo deja de andar) y dar de baja. Con él llegan las reviews no
 * verificadas. `notifyEmails`: a quién más avisar por mail cuando entra una
 * de 2 estrellas o menos (además del aviso en la app).
 */
export const reviewPointSchema = z.object({
	id: z.uuid(),
	localId: localIdSchema,
	/** Como lo ve el cliente en la página («Big Pizza Palermo»). */
	localName: z.string().min(1).max(120),
	code: pointCodeSchema,
	active: z.boolean(),
	notifyEmails: z.array(z.email()).max(10),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime()
})
export type ReviewPoint = z.infer<typeof reviewPointSchema>

/** GET /internal/points */
export const listPointsResponseSchema = z.object({
	points: z.array(reviewPointSchema)
})
export const pointResponseSchema = z.object({ point: reviewPointSchema })

/** POST /internal/points — uno por local (409 si ya hay). */
export const createPointRequestSchema = z.object({
	localId: localIdSchema,
	localName: z.string().trim().min(1).max(120),
	notifyEmails: z.array(z.email()).max(10).default([])
})
export type CreatePointRequest = z.input<typeof createPointRequestSchema>

/** PATCH /internal/points/:id */
export const updatePointRequestSchema = z
	.object({
		localName: z.string().trim().min(1).max(120).optional(),
		active: z.boolean().optional(),
		notifyEmails: z.array(z.email()).max(10).optional()
	})
	.refine(value => Object.keys(value).length > 0, {
		message: 'No hay nada para cambiar.'
	})

/** POST /internal/points/:id/regenerate — código nuevo; el viejo deja de andar. */
