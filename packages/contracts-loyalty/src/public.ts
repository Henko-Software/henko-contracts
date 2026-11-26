import { z } from 'zod'

import { localIdSchema, phoneSchema } from './common.js'
import { movementSchema } from './members.js'

/**
 * Lo público (sin sesión; el BFF pone rate limit por IP y `noindex`). Las
 * respuestas son las mismas exista o no el teléfono: no se puede saber
 * quién es socio.
 */

/** POST /internal/public/signup: hacerse socio por el QR del local. */
export const publicSignupRequestSchema = z.object({
	phone: phoneSchema,
	name: z.string().trim().min(1).max(120),
	email: z.email().trim().max(160).nullable().default(null),
	localId: localIdSchema.nullable().default(null),
	consent: z.literal(true, { error: 'Falta el consentimiento' })
})
export type PublicSignupRequest = z.input<typeof publicSignupRequestSchema>

/** POST /internal/public/links: pedir el link para ver el saldo (por SMS o mail). */
export const publicLinkRequestSchema = z.object({
	phone: phoneSchema,
	/** La dirección pública de la página que abre el link (la pone el BFF). */
	baseUrl: z.url()
})
export type PublicLinkRequest = z.input<typeof publicLinkRequestSchema>

/** Respuesta de las dos: siempre igual. */
export const publicAckResponseSchema = z.object({ ok: z.literal(true) })

/** El código del link: un solo uso, vence a los 15 minutos. */
export const PUBLIC_LINK_MINUTES = 15
export const publicCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{20,64}$/)

/** POST /internal/public/statement: abre el link (lo gasta). */
export const publicStatementRequestSchema = z.object({ code: publicCodeSchema })

/** Lo que ve el socio: su nombre, saldo, lo que vence y sus movimientos. */
export const publicStatementResponseSchema = z.object({
	name: z.string().nullable(),
	/** Los últimos 4 dígitos, para que sepa que es su cuenta. */
	phoneTail: z.string(),
	balance: z.number().int(),
	expiring: z.object({ points: z.number().int(), date: z.string() }).nullable(),
	movements: z.array(
		movementSchema.pick({
			id: true,
			kind: true,
			points: true,
			date: true,
			expiresOn: true
		})
	)
})
export type PublicStatement = z.infer<typeof publicStatementResponseSchema>
