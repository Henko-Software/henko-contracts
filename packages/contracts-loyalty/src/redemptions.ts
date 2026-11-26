import { z } from 'zod'

import { centsSchema, localIdSchema, loyaltyIdSchema } from './common.js'

/**
 * Canje de un socio en la caja. **Sólo con conexión** (decisión asumida): la
 * caja pide el canje, loyalty descuenta los puntos y devuelve el descuento
 * que la venta tiene que aplicar. El canje queda `reserved` hasta que llega
 * la venta (`pos.sale.recorded.v1` con su `redemptionId`); si la venta no
 * se hace, la caja lo cancela (o se devuelve solo a las 24 h).
 */
export const REDEMPTION_STATUSES = [
	'reserved',
	'confirmed',
	'cancelled'
] as const
export const redemptionStatusSchema = z.enum(REDEMPTION_STATUSES)

export const redemptionSchema = z.object({
	id: loyaltyIdSchema,
	memberId: loyaltyIdSchema,
	rewardId: loyaltyIdSchema,
	rewardName: z.string(),
	localId: z.string(),
	points: z.number().int().positive(),
	/** Lo que la caja descuenta de la venta (con IVA). */
	discountCents: z.number().int().min(0),
	/** Si el premio es un artículo, cuál (la caja lo agrega a la venta). */
	articleId: z.string().nullable(),
	status: redemptionStatusSchema,
	saleId: z.string().nullable(),
	createdAt: z.iso.datetime()
})
export type Redemption = z.infer<typeof redemptionSchema>

/**
 * POST /internal/redemptions. Con el mismo `id` no se duplica. La caja
 * manda lo que lleva la venta para calcular el descuento: el subtotal (para
 * un porcentaje o el tope de un descuento fijo) y el precio con IVA del
 * artículo que se regala.
 */
export const createRedemptionRequestSchema = z.object({
	id: loyaltyIdSchema,
	memberId: loyaltyIdSchema,
	rewardId: loyaltyIdSchema,
	localId: localIdSchema,
	subtotalCents: centsSchema,
	articlePriceCents: centsSchema.nullable().default(null)
})
export type CreateRedemptionRequest = z.input<
	typeof createRedemptionRequestSchema
>

export const redemptionResponseSchema = z.object({
	redemption: redemptionSchema,
	balance: z.number().int()
})
export type RedemptionResponse = z.infer<typeof redemptionResponseSchema>

/** El descuento de un premio sobre una venta (lo mismo en loyalty y en la caja). */
export const discountFor = (
	reward: {
		kind: string
		amountCents: number | null
		percent: number | null
	},
	subtotalCents: number,
	articlePriceCents: number | null
): number => {
	switch (reward.kind) {
		case 'free_product':
			return Math.min(articlePriceCents ?? 0, subtotalCents)
		case 'fixed_discount':
			return Math.min(reward.amountCents ?? 0, subtotalCents)
		case 'percent_discount':
			return Math.round((subtotalCents * (reward.percent ?? 0)) / 100)
		default:
			return 0
	}
}
