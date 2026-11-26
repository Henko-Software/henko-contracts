import { z } from 'zod'

import {
	accessEventsResponseSchema,
	accountSecuritySchema,
	changePasswordSchema,
	confirmIdentitySchema,
	enableTotpSchema,
	invitationCheckResponseSchema,
	listUsersQuerySchema,
	listUserSummariesResponseSchema,
	passkeyAuthenticationResponseSchema,
	passkeyNameSchema,
	passkeyOptionsResponseSchema,
	passkeyRegistrationResponseSchema,
	passkeyResponseSchema,
	passwordResetCheckResponseSchema,
	passwordSchema,
	recoveryCodesResponseSchema,
	renamePasskeySchema,
	revokedCountSchema,
	secondFactorMethodSchema,
	sessionsResponseSchema,
	totpSetupResponseSchema,
	updateUserSchema,
	userDetailResponseSchema
} from '@henko-software/contracts-identity'

/**
 * Autenticación completa en la API del front (`henko-bff`). Sin sesión
 * (además del login): Google, segundo paso, llaves de acceso, «Olvidé mi
 * contraseña» y activar una invitación. Con sesión: «Mi cuenta» (`/api/me/*`)
 * y el ABM de usuarios (`/api/users/*`, lo decide identity: admin y
 * superadmin).
 *
 * El segundo paso pendiente viaja en la cookie `henko_login_challenge`
 * (`httpOnly`, 5 minutos): el front nunca ve el desafío.
 */

export const LOGIN_CHALLENGE_COOKIE = 'henko_login_challenge'

/** El paso que falta: el front pide el código o la llave. */
export const secondFactorStepSchema = z.object({
	status: z.literal('second_factor'),
	methods: z.array(secondFactorMethodSchema).min(1),
	expiresAt: z.iso.datetime()
})
export type SecondFactorStep = z.infer<typeof secondFactorStepSchema>

/** GET /api/auth/options — qué formas de entrar ofrece esta instancia. */
export const authOptionsResponseSchema = z.object({
	google: z.boolean(),
	passkeys: z.boolean()
})
export type AuthOptions = z.infer<typeof authOptionsResponseSchema>

/**
 * POST /api/auth/second-factor — `{ method: 'totp' | 'recovery', code }`.
 * Responde el `/me` (`loginResponseSchema` con `status: 'authenticated'`).
 */
export const secondFactorBodySchema = z.object({
	method: z.enum(['totp', 'recovery']),
	code: z.string().trim().min(6).max(20)
})
export type SecondFactorBody = z.infer<typeof secondFactorBodySchema>

/**
 * POST /api/auth/passkey/options · POST /api/auth/second-factor/passkey/options
 * → `{ challengeId, options }` para `navigator.credentials.get()`.
 * POST /api/auth/passkey · POST /api/auth/second-factor/passkey — la
 * respuesta del navegador. Responden el `/me`.
 */
export const passkeyOptionsResultSchema = passkeyOptionsResponseSchema
export type PasskeyOptionsResult = z.infer<typeof passkeyOptionsResultSchema>
export const passkeyLoginBodySchema = z.object({
	challengeId: z.uuid(),
	response: passkeyAuthenticationResponseSchema
})
export type PasskeyLoginBody = z.infer<typeof passkeyLoginBodySchema>

/**
 * GET /api/auth/google/start?mode=login|activate|link[&token=] — redirige a
 * Google (código + PKCE). Vuelve por GET /api/auth/google/callback, que
 * redirige al front: `/` (o `/ingresar?paso=dos-pasos`), `/perfil` al
 * vincular, o `/ingresar?error=<código>` / `/activar?token=…&error=<código>`.
 */
export const googleStartQuerySchema = z.object({
	mode: z.enum(['login', 'activate', 'link']).default('login'),
	/** Con `activate`: el token de la invitación. */
	token: z.string().min(32).max(200).optional(),
	/** Adónde volver después de entrar (ruta interna). */
	volver: z.string().max(200).optional()
})
export type GoogleStartQuery = z.infer<typeof googleStartQuerySchema>

/** POST /api/auth/password/forgot — 202 siempre (exista o no el mail). */
export const forgotPasswordBodySchema = z.object({ email: z.email() })
/** POST /api/auth/password/check · /api/auth/invitation/check — `{ token }`. */
export const tokenBodySchema = z.object({ token: z.string().min(32).max(200) })
export const passwordCheckResultSchema = passwordResetCheckResponseSchema
/** POST /api/auth/password/reset — 204; cierra todas las sesiones. */
export const resetPasswordBodySchema = z.object({
	token: z.string().min(32).max(200),
	password: passwordSchema
})

export const invitationCheckResultSchema = invitationCheckResponseSchema
/** POST /api/auth/invitation/accept — activa con contraseña; responde el `/me`. */
export const acceptInvitationBodySchema = resetPasswordBodySchema
/**
 * POST /api/auth/invitation/passkey/options — `{ token }` → opciones para
 * crear la llave; POST /api/auth/invitation/passkey activa con ella y
 * responde el `/me`.
 */
export const acceptInvitationPasskeyBodySchema = z.object({
	token: z.string().min(32).max(200),
	challengeId: z.uuid(),
	name: passkeyNameSchema,
	response: passkeyRegistrationResponseSchema
})

// ---------- Mi cuenta

/** GET /api/me/security · DELETE /api/me/google (responde lo mismo) */
export const accountSecurityResultSchema = accountSecuritySchema
/** POST /api/me/password — 204; cierra las demás sesiones. */
export const changePasswordBodySchema = changePasswordSchema.omit({
	token: true
})
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>
/** POST /api/me/totp/setup */
export const totpSetupResultSchema = totpSetupResponseSchema
/** POST /api/me/totp/enable → códigos de recuperación (una sola vez). */
export const enableTotpBodySchema = enableTotpSchema
export const recoveryCodesResultSchema = recoveryCodesResponseSchema
/** POST /api/me/totp/disable (204) · POST /api/me/recovery-codes */
export const confirmIdentityBodySchema = confirmIdentitySchema
export type ConfirmIdentityBody = z.infer<typeof confirmIdentityBodySchema>
/**
 * POST /api/me/passkeys/options → `passkeyOptionsResultSchema`;
 * POST /api/me/passkeys → `{ passkey }`; PATCH /api/me/passkeys/:id
 * `{ name }`; DELETE /api/me/passkeys/:id (204).
 */
export const registerPasskeyBodySchema = z.object({
	challengeId: z.uuid(),
	name: passkeyNameSchema,
	response: passkeyRegistrationResponseSchema
})
export type RegisterPasskeyBody = z.infer<typeof registerPasskeyBodySchema>
export const renamePasskeyBodySchema = renamePasskeySchema
export const passkeyResultSchema = passkeyResponseSchema
/**
 * GET /api/me/sessions; DELETE /api/me/sessions/:id (204);
 * POST /api/me/sessions/revoke-others → `{ revoked }`.
 */
export const sessionsResultSchema = sessionsResponseSchema
export const revokedCountResultSchema = revokedCountSchema

// ---------- Usuarios (admin y superadmin)

/**
 * GET /api/users?q=&role=&status=&localId=&secondFactor= — filtros acumulables (Y entre
 * filtros, O dentro de uno; `a,b` o repetidos).
 */
export const usersQuerySchema = listUsersQuerySchema
export const userSummariesResultSchema = listUserSummariesResponseSchema
/**
 * GET /api/users/:id · PATCH /api/users/:id — la ficha.
 * POST /api/users/:id/disable · /enable · /invitation (reenviar) ·
 * /invitation/revoke · /second-factor/reset (sólo superadmin): la ficha.
 */
export const userDetailResultSchema = userDetailResponseSchema
export const updateUserBodySchema = updateUserSchema
/**
 * GET /api/users/:id/sessions; DELETE /api/users/:id/sessions/:sessionId
 * (204); POST /api/users/:id/sessions/revoke-all → `{ revoked }`.
 * GET /api/users/:id/access — registro de accesos.
 */
export const accessEventsResultSchema = accessEventsResponseSchema

/** GET /api/locals — los locales de la instancia, para asignarlos a una persona. */
export { listLocalsResponseSchema as localsResultSchema } from '@henko-software/contracts-identity'
