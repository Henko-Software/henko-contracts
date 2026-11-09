import { z } from 'zod'

import {
	commandResultSchema,
	deviceSessionResponseSchema,
	posDeviceSchema,
	posSaleSchema,
	posSnapshotSchema,
	syncRequestSchema,
	voidSaleRequestSchema
} from '@henko-software/contracts-pos'

/**
 * La caja del local (`/caja`), con `pos`. Todo con el flag `pos`; la cookie
 * `httpOnly` de la caja (`POS_DEVICE_COOKIE`) identifica al dispositivo y la
 * pone el BFF al enrolar. Permisos y alcance por local los decide pos.
 */

/** Cookie de la caja: `<deviceId>.<secret>`. El front nunca la ve. */
export const POS_DEVICE_COOKIE = 'henko_pos_device'

/** POST /api/pos/devices — enrolar esta caja (identity + pos). Pone la cookie. */
export const enrollPosDeviceBodySchema = z.object({
	name: z.string().trim().min(1).max(80),
	localId: z.string().min(1).max(60)
})
export type EnrollPosDeviceBody = z.infer<typeof enrollPosDeviceBodySchema>
export const enrollPosDeviceResponseSchema = z.object({
	device: posDeviceSchema
})

/** GET /api/pos/session — lo que la caja guarda antes de cortarse. */
export const bffPosSessionResponseSchema = deviceSessionResponseSchema
export type BffPosSession = z.infer<typeof bffPosSessionResponseSchema>

/** GET /api/pos/snapshot?since= */
export const bffPosSnapshotQuerySchema = z.object({
	since: z.string().max(64).optional()
})
export const bffPosSnapshotResponseSchema = z.discriminatedUnion('unchanged', [
	z.object({ unchanged: z.literal(true), version: z.string() }),
	z.object({ unchanged: z.literal(false), snapshot: posSnapshotSchema })
])
export type BffPosSnapshot = z.infer<typeof bffPosSnapshotResponseSchema>

/** POST /api/pos/sync */
export const bffPosSyncBodySchema = syncRequestSchema
export const bffPosSyncResponseSchema = z.object({
	results: z.array(commandResultSchema),
	serverAt: z.iso.datetime()
})
export type BffPosSyncResponse = z.infer<typeof bffPosSyncResponseSchema>

/** GET /api/pos/review — lo que quedó para revisar en el local de la caja. */
export const bffPosReviewResponseSchema = z.object({
	sales: z.array(posSaleSchema)
})

/** POST /api/pos/sales/:id/void — anular (sólo con conexión). */
export const bffPosVoidSaleBodySchema = voidSaleRequestSchema
