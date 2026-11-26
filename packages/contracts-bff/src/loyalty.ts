import { z } from 'zod'

import {
	adjustPointsRequestSchema,
	createMemberRequestSchema,
	createRedemptionRequestSchema,
	createTeamRequestSchema,
	decideTeamRequestSchema,
	listMembersQuerySchema,
	listMembersResponseSchema,
	listRewardsQuerySchema,
	listRewardsResponseSchema,
	listTeamMembersQuerySchema,
	listTeamMembersResponseSchema,
	listTeamRequestsQuerySchema,
	listTeamRequestsResponseSchema,
	localIdSchema,
	loyaltyRulesSchema,
	loyaltyStatsQuerySchema,
	loyaltyStatsResponseSchema,
	memberDetailResponseSchema,
	memberLookupResponseSchema,
	memberResponseSchema,
	phoneSchema,
	publicAckResponseSchema,
	publicSignupRequestSchema,
	publicStatementRequestSchema,
	publicStatementResponseSchema,
	redemptionResponseSchema,
	rewardInputSchema,
	rewardResponseSchema,
	rulesResponseSchema,
	teamGrantRequestSchema,
	teamMemberDetailResponseSchema,
	teamRankingQuerySchema,
	teamRankingResponseSchema,
	teamRequestResponseSchema,
	updateMemberRequestSchema
} from '@henko-software/contracts-loyalty'

/**
 * Puntos (`henko-loyalty`). Flags: `puntos.clientes` (socios, premios de
 * clientes, números y lo de la caja, que además pide `pos`), `puntos.equipo`
 * (empleados, premios del equipo, pedidos y ranking); las reglas, con
 * cualquiera de las dos. Permisos y alcance por local los decide loyalty.
 * Las formas son las del contrato de loyalty.
 */

/** GET /api/loyalty/members · POST /api/loyalty/members */
export const bffListMembersQuerySchema = listMembersQuerySchema
export const bffListMembersResponseSchema = listMembersResponseSchema
export const bffCreateMemberBodySchema = createMemberRequestSchema
export const bffMemberResponseSchema = memberResponseSchema
/** GET /api/loyalty/members/:id · PUT /api/loyalty/members/:id */
export const bffMemberDetailResponseSchema = memberDetailResponseSchema
export const bffUpdateMemberBodySchema = updateMemberRequestSchema
/** POST /api/loyalty/members/:id/adjustments */
export const bffAdjustPointsBodySchema = adjustPointsRequestSchema

/** GET /api/loyalty/rewards · POST /api/loyalty/rewards · PUT /api/loyalty/rewards/:id */
export const bffListRewardsQuerySchema = listRewardsQuerySchema
export const bffListRewardsResponseSchema = listRewardsResponseSchema
export const bffCreateRewardBodySchema = z.object({
	id: z.uuid(),
	reward: rewardInputSchema
})
export const bffUpdateRewardBodySchema = rewardInputSchema
export const bffRewardResponseSchema = rewardResponseSchema

/** GET /api/loyalty/rules · PUT /api/loyalty/rules (body = `rules`) */
export const bffRulesResponseSchema = rulesResponseSchema
export const bffUpdateRulesBodySchema = loyaltyRulesSchema

/** GET /api/loyalty/stats */
export const bffLoyaltyStatsQuerySchema = loyaltyStatsQuerySchema
export const bffLoyaltyStatsResponseSchema = loyaltyStatsResponseSchema

/**
 * La caja (`/caja`): con `pos` y `puntos.clientes`. El local va en el
 * pedido (el de la caja); loyalty mira que esté al alcance de la persona.
 *
 * GET /api/loyalty/caja/members?phone=
 */
export const bffCajaLookupQuerySchema = z.object({ phone: phoneSchema })
export const bffCajaLookupResponseSchema = memberLookupResponseSchema
/** POST /api/loyalty/caja/members: alta en la caja (canal `pos`). */
export const bffCajaCreateMemberBodySchema = createMemberRequestSchema
	.omit({ channel: true })
	.extend({ localId: localIdSchema })
/** GET /api/loyalty/caja/rewards?localId= : los premios vigentes en el local. */
export const bffCajaRewardsQuerySchema = z.object({ localId: localIdSchema })
/** POST /api/loyalty/caja/redemptions (sólo con conexión) */
export const bffCajaRedemptionBodySchema = createRedemptionRequestSchema
export const bffCajaRedemptionResponseSchema = redemptionResponseSchema
/** POST /api/loyalty/caja/redemptions/:id/cancel: la venta no se hizo. */

/** Equipo, con `puntos.equipo`. GET /api/loyalty/team/members (copia la nómina de people antes). */
export const bffListTeamMembersQuerySchema = listTeamMembersQuerySchema
export const bffListTeamMembersResponseSchema = listTeamMembersResponseSchema
/** GET /api/loyalty/team/members/:id · GET /api/loyalty/team/me */
export const bffTeamMemberDetailResponseSchema = teamMemberDetailResponseSchema
/** POST /api/loyalty/team/members/:id/grants */
export const bffTeamGrantBodySchema = teamGrantRequestSchema
/** GET /api/loyalty/team/requests · POST /api/loyalty/team/requests */
export const bffListTeamRequestsQuerySchema = listTeamRequestsQuerySchema
export const bffListTeamRequestsResponseSchema = listTeamRequestsResponseSchema
export const bffCreateTeamRequestBodySchema = createTeamRequestSchema
export const bffTeamRequestResponseSchema = teamRequestResponseSchema
/** POST /api/loyalty/team/requests/:id/decision */
export const bffDecideTeamRequestBodySchema = decideTeamRequestSchema
/** GET /api/loyalty/team/ranking */
export const bffTeamRankingQuerySchema = teamRankingQuerySchema
export const bffTeamRankingResponseSchema = teamRankingResponseSchema

/**
 * Lo público, sin sesión (rate limit por IP, `noindex`). Responde igual
 * exista o no el teléfono.
 *
 * POST /api/public/loyalty/signup · POST /api/public/loyalty/links
 */
export const bffPublicSignupBodySchema = publicSignupRequestSchema
export const bffPublicLinkBodySchema = z.object({ phone: phoneSchema })
export const bffPublicAckResponseSchema = publicAckResponseSchema
/** POST /api/public/loyalty/statement: abre el link (un solo uso). */
export const bffPublicStatementBodySchema = publicStatementRequestSchema
export const bffPublicStatementResponseSchema = publicStatementResponseSchema
