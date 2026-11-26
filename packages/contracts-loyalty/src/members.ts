import { z } from 'zod'

import { booleanParam, listParam } from '@henko-software/contracts-common'

import {
	actorRefSchema,
	isoDateSchema,
	localIdSchema,
	loyaltyIdSchema,
	phoneSchema,
	pointsSchema,
	recordStatusSchema
} from './common.js'

/** Por dónde se hizo socio (y dio el consentimiento). */
export const SIGNUP_CHANNELS = ['pos', 'public', 'backoffice'] as const
export const signupChannelSchema = z.enum(SIGNUP_CHANNELS)

/** Un socio: un teléfono por instancia. El saldo se calcula, nunca se edita. */
export const memberSchema = z.object({
	id: loyaltyIdSchema,
	phone: z.string(),
	name: z.string().nullable(),
	email: z.string().nullable(),
	/** El local donde se hizo socio (`null` si fue por la página pública sin local). */
	homeLocalId: z.string().nullable(),
	channel: signupChannelSchema,
	consentAt: z.iso.datetime(),
	status: recordStatusSchema,
	balance: z.number().int(),
	/** Lo que vence en los próximos 30 días (lo más cercano primero). */
	expiring: z
		.object({ points: z.number().int().positive(), date: isoDateSchema })
		.nullable(),
	lastActivityAt: z.iso.datetime().nullable(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime()
})
export type Member = z.infer<typeof memberSchema>

const memberFields = {
	name: z.string().trim().min(1).max(120).nullable(),
	email: z.email().trim().max(160).nullable()
}

/**
 * POST /internal/members (alta en la caja o en el back-office). Con el mismo
 * `id` no se duplica; con un teléfono que ya es socio, 409
 * `loyalty.phone_taken` con el socio existente en `details.memberId`.
 * Sin consentimiento no hay alta.
 */
export const createMemberRequestSchema = z.object({
	id: loyaltyIdSchema,
	phone: phoneSchema,
	...memberFields,
	localId: localIdSchema.nullable(),
	channel: signupChannelSchema,
	consent: z.literal(true, { error: 'Falta el consentimiento' })
})
export type CreateMemberRequest = z.input<typeof createMemberRequestSchema>

/** PUT /internal/members/:id: nombre, mail y archivar/reactivar. El teléfono no cambia. */
export const updateMemberRequestSchema = z.object({
	...memberFields,
	status: recordStatusSchema
})
export type UpdateMemberRequest = z.input<typeof updateMemberRequestSchema>

export const BALANCE_FILTERS = ['positive', 'zero', 'negative'] as const

/** GET /internal/members: Y entre filtros, O dentro de uno. */
export const listMembersQuerySchema = z.object({
	/** Nombre, teléfono o mail. */
	query: z.string().trim().max(120).optional(),
	statuses: listParam(recordStatusSchema),
	/** Local de alta o con movimientos ahí. */
	localIds: listParam(localIdSchema),
	channels: listParam(signupChannelSchema),
	balances: listParam(z.enum(BALANCE_FILTERS)),
	/** Con puntos que vencen en los próximos 30 días. */
	expiring: booleanParam.optional(),
	limit: z.coerce.number().int().min(1).max(500).default(100),
	offset: z.coerce.number().int().min(0).default(0)
})
export type ListMembersQuery = z.output<typeof listMembersQuerySchema>

export const listMembersResponseSchema = z.object({
	members: z.array(memberSchema),
	total: z.number().int()
})
export const memberResponseSchema = z.object({ member: memberSchema })

/** GET /internal/members/by-phone/:phone: la caja identifica al socio. */
export const memberLookupResponseSchema = z.object({
	member: memberSchema.nullable()
})

export const MOVEMENT_KINDS = [
	/** Suma por una venta. */
	'earn',
	/** Canje de un premio. */
	'redeem',
	/** Se devolvió un canje (venta abandonada o anulada). */
	'redeem_cancel',
	/** Vencieron (FIFO, a los 12 meses). */
	'expire',
	/** Ajuste manual con motivo (auditado). */
	'adjust',
	/** Se anuló la venta que los sumó. */
	'reverse'
] as const
export const movementKindSchema = z.enum(MOVEMENT_KINDS)
export type MovementKind = z.infer<typeof movementKindSchema>

/** Un renglón de la cuenta corriente de puntos. No se edita ni se borra. */
export const movementSchema = z.object({
	id: loyaltyIdSchema,
	memberId: loyaltyIdSchema,
	kind: movementKindSchema,
	points: z.number().int(),
	at: z.iso.datetime(),
	/** Fecha del hecho (la de la venta, si viene de una). */
	date: isoDateSchema,
	localId: z.string().nullable(),
	saleId: z.string().nullable(),
	redemptionId: z.string().nullable(),
	/** Hasta cuándo valen (sólo lo que suma). */
	expiresOn: isoDateSchema.nullable(),
	reason: z.string().nullable(),
	actor: actorRefSchema
})
export type Movement = z.infer<typeof movementSchema>

/** GET /internal/members/:id: la ficha con su cuenta corriente (lo más nuevo primero). */
export const memberDetailResponseSchema = z.object({
	member: memberSchema,
	movements: z.array(movementSchema)
})
export type MemberDetail = z.infer<typeof memberDetailResponseSchema>

/** POST /internal/members/:id/adjustments: ajuste manual, siempre con motivo. */
export const adjustPointsRequestSchema = z.object({
	id: loyaltyIdSchema,
	points: pointsSchema,
	reason: z.string().trim().min(3).max(300)
})
export type AdjustPointsRequest = z.input<typeof adjustPointsRequestSchema>
