import { z } from 'zod'

import { articleIdSchema, isoDateSchema, localIdSchema } from './common.js'

/**
 * Las reglas de la instancia (una sola configuración, la edita admin).
 * Los valores por defecto son decisiones asumidas (ver
 * `henko-relevamiento/decisiones-asumidas.md`).
 */

/** 1 punto cada $1.000 netos (sin IVA), en centavos. */
export const DEFAULT_CENTS_PER_POINT = 100_000
/** Los puntos vencen a los 12 meses de sumarse (FIFO). */
export const DEFAULT_EXPIRY_MONTHS = 12
/** Canjes por socio por día. */
export const DEFAULT_DAILY_REDEMPTIONS = 1
/** Review verificada desde 4 estrellas: puntos al cajero. */
export const DEFAULT_REVIEW_MIN_STARS = 4
export const DEFAULT_REVIEW_POINTS = 10
/** Un canje reservado en la caja que no llegó con una venta se devuelve a las 24 h. */
export const REDEMPTION_HOLD_HOURS = 24
/** Lo que se vendió a un teléfono que todavía no es socio espera el alta 30 días. */
export const PENDING_ACCRUAL_DAYS = 30

/**
 * Multiplicador opcional: los días y artículos que coinciden multiplican
 * los puntos del renglón. Si varios coinciden, gana el mayor (no se
 * acumulan). Días de la semana: 0 = domingo.
 */
export const multiplierSchema = z.object({
	id: z.uuid(),
	label: z.string().trim().min(1).max(80),
	/** Vacío = todos los días. */
	weekdays: z.array(z.number().int().min(0).max(6)).max(7).default([]),
	/** Vacío = todos los artículos. */
	articleIds: z.array(articleIdSchema).max(500).default([]),
	factor: z.number().gt(1).max(10),
	validFrom: isoDateSchema.nullable().default(null),
	validTo: isoDateSchema.nullable().default(null)
})
export type Multiplier = z.infer<typeof multiplierSchema>

/** Meta de venta del turno: si el turno vende al menos eso (neto), puntos a quien lo abrió. */
export const shiftGoalSchema = z.object({
	id: z.uuid(),
	/** `null` = vale para todos los locales; la del local gana. */
	localId: localIdSchema.nullable(),
	minNetCents: z.number().int().positive(),
	points: z.number().int().positive().max(100_000)
})
export type ShiftGoal = z.infer<typeof shiftGoalSchema>

export const loyaltyRulesSchema = z.object({
	customers: z.object({
		centsPerPoint: z.number().int().min(100).max(100_000_000),
		multipliers: z.array(multiplierSchema).max(50),
		expiryMonths: z.number().int().min(1).max(60),
		dailyRedemptions: z.number().int().min(1).max(20)
	}),
	team: z.object({
		reviewMinStars: z.number().int().min(1).max(5),
		/** 0 = no da puntos por reviews. */
		reviewPoints: z.number().int().min(0).max(100_000),
		shiftGoals: z.array(shiftGoalSchema).max(200)
	})
})
export type LoyaltyRules = z.infer<typeof loyaltyRulesSchema>
export type LoyaltyRulesInput = z.input<typeof loyaltyRulesSchema>

export const DEFAULT_RULES: LoyaltyRules = {
	customers: {
		centsPerPoint: DEFAULT_CENTS_PER_POINT,
		multipliers: [],
		expiryMonths: DEFAULT_EXPIRY_MONTHS,
		dailyRedemptions: DEFAULT_DAILY_REDEMPTIONS
	},
	team: {
		reviewMinStars: DEFAULT_REVIEW_MIN_STARS,
		reviewPoints: DEFAULT_REVIEW_POINTS,
		shiftGoals: []
	}
}

/** GET /internal/rules · PUT /internal/rules (con el mismo cuerpo). */
export const rulesResponseSchema = z.object({
	rules: loyaltyRulesSchema,
	updatedAt: z.iso.datetime().nullable()
})
