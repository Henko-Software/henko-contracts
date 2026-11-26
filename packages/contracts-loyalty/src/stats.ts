import { z } from 'zod'

import { listParam } from '@henko-software/contracts-common'

import { isoDateSchema, localIdSchema, periodQuerySchema } from './common.js'

/** Un socio está activo si tuvo un movimiento propio en los últimos 90 días. */
export const ACTIVE_MEMBER_DAYS = 90

/** GET /internal/stats?from&to&localIds: los números de los puntos de clientes. */
export const loyaltyStatsQuerySchema = periodQuerySchema.extend({
	localIds: listParam(localIdSchema)
})
export type LoyaltyStatsQuery = z.output<typeof loyaltyStatsQuerySchema>

const totalsSchema = z.object({
	/** Sumados por ventas (menos los revertidos por anulación). */
	earned: z.number().int(),
	redeemed: z.number().int(),
	expired: z.number().int(),
	adjusted: z.number().int(),
	redemptions: z.number().int()
})

export const loyaltyStatsResponseSchema = z.object({
	from: isoDateSchema,
	to: isoDateSchema,
	members: z.number().int(),
	activeMembers: z.number().int(),
	newMembers: z.number().int(),
	/** Puntos vivos en las cuentas hoy. */
	outstanding: z.number().int(),
	totals: totalsSchema,
	byLocal: z.array(totalsSchema.extend({ localId: z.string().nullable() }))
})
export type LoyaltyStats = z.infer<typeof loyaltyStatsResponseSchema>
