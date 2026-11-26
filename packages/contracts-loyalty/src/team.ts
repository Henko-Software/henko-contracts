import { z } from 'zod'

import { listParam } from '@henko-software/contracts-common'

import {
	actorRefSchema,
	isoDateSchema,
	localIdSchema,
	loyaltyIdSchema,
	periodQuerySchema,
	pointsSchema
} from './common.js'

/**
 * Puntos del equipo (incentivos para los empleados de henko-people). La
 * persona es el empleado (id de people); el usuario de identity, si tiene,
 * sirve para atribuirle lo que hizo en la caja y para que vea sus puntos.
 * Los puntos del equipo no vencen (decisión asumida).
 */

/** Un empleado como lo conoce loyalty (copia de people, la manda el BFF). */
export const teamMemberSchema = z.object({
	id: z.string().min(1).max(80),
	userId: z.string().nullable(),
	name: z.string(),
	localId: z.string().nullable(),
	active: z.boolean(),
	balance: z.number().int()
})
export type TeamMember = z.infer<typeof teamMemberSchema>

/** PUT /internal/team/members: el BFF copia la nómina de people (alta o cambio). */
export const syncTeamMembersRequestSchema = z.object({
	members: z
		.array(
			z.object({
				id: z.string().min(1).max(80),
				userId: z.string().min(1).max(80).nullable(),
				name: z.string().trim().min(1).max(160),
				localId: localIdSchema.nullable(),
				active: z.boolean()
			})
		)
		.max(5000)
})
export type SyncTeamMembersRequest = z.input<
	typeof syncTeamMembersRequestSchema
>

export const listTeamMembersQuerySchema = z.object({
	query: z.string().trim().max(120).optional(),
	localIds: listParam(localIdSchema),
	active: z
		.enum(['true', 'false'])
		.transform(v => v === 'true')
		.optional()
})
export const listTeamMembersResponseSchema = z.object({
	members: z.array(teamMemberSchema)
})

export const TEAM_MOVEMENT_KINDS = [
	/** Review verificada buena atribuida al cajero. */
	'review',
	/** Meta de venta del turno cumplida. */
	'goal',
	/** Otorgamiento manual del encargado, con motivo. */
	'grant',
	/** Pedido de canje (se descuenta al pedir). */
	'redeem',
	/** Pedido rechazado o cancelado: vuelven los puntos. */
	'refund'
] as const
export const teamMovementKindSchema = z.enum(TEAM_MOVEMENT_KINDS)
export type TeamMovementKind = z.infer<typeof teamMovementKindSchema>

export const teamMovementSchema = z.object({
	id: loyaltyIdSchema,
	memberId: z.string(),
	kind: teamMovementKindSchema,
	points: z.number().int(),
	at: z.iso.datetime(),
	date: isoDateSchema,
	localId: z.string().nullable(),
	/** De dónde vino: la review, el turno, el pedido. */
	sourceId: z.string().nullable(),
	reason: z.string().nullable(),
	actor: actorRefSchema
})
export type TeamMovement = z.infer<typeof teamMovementSchema>

/** POST /internal/team/members/:id/grants: otorgar (o corregir) a mano, con motivo. */
export const teamGrantRequestSchema = z.object({
	id: loyaltyIdSchema,
	points: pointsSchema,
	reason: z.string().trim().min(3).max(300)
})
export type TeamGrantRequest = z.input<typeof teamGrantRequestSchema>

export const TEAM_REQUEST_STATUSES = [
	'pending',
	'approved',
	'rejected',
	'cancelled'
] as const
export const teamRequestStatusSchema = z.enum(TEAM_REQUEST_STATUSES)

export const teamRequestSchema = z.object({
	id: loyaltyIdSchema,
	memberId: z.string(),
	memberName: z.string(),
	localId: z.string().nullable(),
	rewardId: loyaltyIdSchema,
	rewardName: z.string(),
	points: z.number().int().positive(),
	status: teamRequestStatusSchema,
	note: z.string().nullable(),
	/** Motivo al rechazar. */
	decisionNote: z.string().nullable(),
	decidedBy: actorRefSchema.nullable(),
	decidedAt: z.iso.datetime().nullable(),
	createdAt: z.iso.datetime()
})
export type TeamRequest = z.infer<typeof teamRequestSchema>

/**
 * POST /internal/team/requests: pide un premio del equipo. El empleado para
 * sí mismo (sin `memberId`, el de su usuario) o el encargado para alguien
 * de su local.
 */
export const createTeamRequestSchema = z.object({
	id: loyaltyIdSchema,
	rewardId: loyaltyIdSchema,
	memberId: z.string().min(1).max(80).nullable().default(null),
	note: z.string().trim().max(300).nullable().default(null)
})
export type CreateTeamRequest = z.input<typeof createTeamRequestSchema>

/** POST /internal/team/requests/:id/decision: aprueba o rechaza el encargado/admin. */
export const decideTeamRequestSchema = z.discriminatedUnion('decision', [
	z.object({
		decision: z.literal('approve'),
		note: z.string().trim().max(300).nullable().default(null)
	}),
	z.object({
		decision: z.literal('reject'),
		note: z.string().trim().min(3).max(300)
	}),
	/** El que lo pidió se arrepiente (sólo mientras está pendiente). */
	z.object({
		decision: z.literal('cancel'),
		note: z.string().trim().max(300).nullable().default(null)
	})
])
export type DecideTeamRequest = z.input<typeof decideTeamRequestSchema>

export const listTeamRequestsQuerySchema = z.object({
	statuses: listParam(teamRequestStatusSchema),
	localIds: listParam(localIdSchema),
	memberIds: listParam(z.string().min(1).max(80))
})
export const listTeamRequestsResponseSchema = z.object({
	requests: z.array(teamRequestSchema)
})
export const teamRequestResponseSchema = z.object({
	request: teamRequestSchema
})

/** GET /internal/team/ranking?from&to&localIds: lo ganado en el período (sin canjes). */
export const teamRankingQuerySchema = periodQuerySchema.extend({
	localIds: listParam(localIdSchema)
})
export const teamRankingResponseSchema = z.object({
	from: isoDateSchema,
	to: isoDateSchema,
	rows: z.array(
		z.object({
			position: z.number().int().positive(),
			memberId: z.string(),
			name: z.string(),
			localId: z.string().nullable(),
			earned: z.number().int(),
			balance: z.number().int()
		})
	)
})
export type TeamRanking = z.infer<typeof teamRankingResponseSchema>

/** GET /internal/team/members/:id · GET /internal/team/me (el empleado del usuario). */
export const teamMemberDetailResponseSchema = z.object({
	member: teamMemberSchema,
	movements: z.array(teamMovementSchema),
	requests: z.array(teamRequestSchema)
})
export type TeamMemberDetail = z.infer<typeof teamMemberDetailResponseSchema>
