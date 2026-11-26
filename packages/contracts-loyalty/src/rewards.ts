import { z } from 'zod'

import { listParam } from '@henko-software/contracts-common'

import {
	articleIdSchema,
	centsSchema,
	isoDateSchema,
	localIdSchema,
	loyaltyIdSchema,
	recordStatusSchema
} from './common.js'

/** De quién es el premio: los socios (clientes) o el equipo (empleados). */
export const REWARD_AUDIENCES = ['customer', 'team'] as const
export const rewardAudienceSchema = z.enum(REWARD_AUDIENCES)
export type RewardAudience = z.infer<typeof rewardAudienceSchema>

/**
 * Qué da:
 * - `free_product`: un artículo gratis (la caja lo suma y lo descuenta);
 * - `fixed_discount`: un descuento fijo en pesos sobre la venta;
 * - `percent_discount`: un porcentaje de la venta;
 * - `perk`: algo fuera de la caja (premios del equipo: un día libre, un vale).
 */
export const REWARD_KINDS = [
	'free_product',
	'fixed_discount',
	'percent_discount',
	'perk'
] as const
export const rewardKindSchema = z.enum(REWARD_KINDS)
export type RewardKind = z.infer<typeof rewardKindSchema>

export const rewardSchema = z.object({
	id: loyaltyIdSchema,
	audience: rewardAudienceSchema,
	name: z.string(),
	description: z.string().nullable(),
	kind: rewardKindSchema,
	articleId: z.string().nullable(),
	amountCents: z.number().int().nullable(),
	percent: z.number().nullable(),
	costPoints: z.number().int().positive(),
	validFrom: isoDateSchema.nullable(),
	validTo: isoDateSchema.nullable(),
	/** Vacío = en todos los locales. */
	localIds: z.array(z.string()),
	status: recordStatusSchema,
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime()
})
export type Reward = z.infer<typeof rewardSchema>

/** POST /internal/rewards (con `id` repetido no se duplica) · PUT /internal/rewards/:id */
export const rewardInputSchema = z
	.object({
		audience: rewardAudienceSchema,
		name: z.string().trim().min(1).max(120),
		description: z.string().trim().max(2000).nullable(),
		kind: rewardKindSchema,
		articleId: articleIdSchema.nullable(),
		amountCents: centsSchema.positive().nullable(),
		percent: z.number().gt(0).max(100).nullable(),
		costPoints: z.number().int().positive().max(1_000_000),
		validFrom: isoDateSchema.nullable(),
		validTo: isoDateSchema.nullable(),
		localIds: z.array(localIdSchema).max(500).default([]),
		status: recordStatusSchema.default('active')
	})
	.superRefine((reward, context) => {
		const issue = (path: string, message: string) =>
			context.addIssue({ code: 'custom', path: [path], message })
		if (reward.kind === 'free_product' && !reward.articleId)
			issue('articleId', 'Falta el artículo que se regala')
		if (reward.kind === 'fixed_discount' && !reward.amountCents)
			issue('amountCents', 'Falta el monto del descuento')
		if (reward.kind === 'percent_discount' && !reward.percent)
			issue('percent', 'Falta el porcentaje')
		if (reward.audience === 'team' && reward.kind !== 'perk')
			issue('kind', 'Los premios del equipo no se cobran en la caja')
		if (reward.audience === 'customer' && reward.kind === 'perk')
			issue('kind', 'Los premios de los socios se canjean en la caja')
		if (reward.validFrom && reward.validTo && reward.validTo < reward.validFrom)
			issue('validTo', 'La vigencia termina antes de empezar')
	})
export type RewardInput = z.input<typeof rewardInputSchema>
export const createRewardRequestSchema = z.object({
	id: loyaltyIdSchema,
	reward: rewardInputSchema
})

/** GET /internal/rewards: Y entre filtros, O dentro de uno. */
export const listRewardsQuerySchema = z.object({
	query: z.string().trim().max(120).optional(),
	audiences: listParam(rewardAudienceSchema),
	kinds: listParam(rewardKindSchema),
	statuses: listParam(recordStatusSchema),
	/** Los que valen en ese local (los de todos los locales también). */
	localIds: listParam(localIdSchema),
	/** Sólo los vigentes hoy. */
	current: z
		.enum(['true', 'false'])
		.transform(v => v === 'true')
		.optional()
})
export type ListRewardsQuery = z.output<typeof listRewardsQuerySchema>

export const listRewardsResponseSchema = z.object({
	rewards: z.array(rewardSchema)
})
export const rewardResponseSchema = z.object({ reward: rewardSchema })

/** ¿Vale este premio hoy en ese local? */
export const rewardAvailable = (
	reward: Pick<Reward, 'status' | 'validFrom' | 'validTo' | 'localIds'>,
	today: string,
	localId: string | null
): boolean =>
	reward.status === 'active' &&
	(!reward.validFrom || reward.validFrom <= today) &&
	(!reward.validTo || reward.validTo >= today) &&
	(reward.localIds.length === 0 ||
		(localId !== null && reward.localIds.includes(localId)))
