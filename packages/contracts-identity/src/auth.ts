import { z } from 'zod'

import { listParam } from '@henko-software/contracts-common'

import {
	createSessionResponseSchema,
	passwordSchema,
	userSchema,
	userStatusSchema
} from './identity.js'
import { roleSchema } from './roles.js'

/**
 * Autenticación completa de identity: recuperar contraseña, invitar y
 * activar, ABM de usuarios, Google (OIDC lo hace el BFF; identity recibe el
 * mail verificado), dos pasos con código (TOTP) y códigos de recuperación,
 * llaves de acceso (WebAuthn), sesiones y registro de accesos.
 *
 * Reglas que no cambian:
 * - Los links (reset, invitación) son de un solo uso, vencen y en la base se
 *   guarda sólo su hash. El token viaja en el link y vuelve en el cuerpo.
 * - Pedir un reset responde lo mismo exista o no el mail.
 * - Lo que vuelve de un login es siempre `loginResultSchema`: la sesión, o
 *   que falta el segundo paso (con un desafío de un solo uso).
 */

// ---------- Lo que viaja del navegador (WebAuthn)

/**
 * Opciones de WebAuthn tal como las arma identity (`PublicKeyCredential*
 * OptionsJSON`). El BFF y el front las pasan sin tocar al navegador.
 */
export const webauthnOptionsSchema = z.record(z.string(), z.unknown())
export type WebauthnOptions = z.infer<typeof webauthnOptionsSchema>

const base64url = z
	.string()
	.min(1)
	.max(16_384)
	.regex(/^[A-Za-z0-9_-]+$/)

/** Respuesta de `navigator.credentials.create()` en JSON (alta de una llave). */
export const passkeyRegistrationResponseSchema = z.object({
	id: base64url,
	rawId: base64url,
	type: z.literal('public-key'),
	response: z.object({
		clientDataJSON: base64url,
		attestationObject: base64url,
		transports: z.array(z.string().max(40)).max(10).optional(),
		authenticatorData: base64url.optional(),
		publicKey: base64url.optional(),
		publicKeyAlgorithm: z.number().int().optional()
	}),
	authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional(),
	clientExtensionResults: z.record(z.string(), z.unknown()).default({})
})
export type PasskeyRegistrationResponse = z.infer<
	typeof passkeyRegistrationResponseSchema
>

/** Respuesta de `navigator.credentials.get()` en JSON (entrar con una llave). */
export const passkeyAuthenticationResponseSchema = z.object({
	id: base64url,
	rawId: base64url,
	type: z.literal('public-key'),
	response: z.object({
		clientDataJSON: base64url,
		authenticatorData: base64url,
		signature: base64url,
		userHandle: base64url.optional()
	}),
	authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional(),
	clientExtensionResults: z.record(z.string(), z.unknown()).default({})
})
export type PasskeyAuthenticationResponse = z.infer<
	typeof passkeyAuthenticationResponseSchema
>

// ---------- Login en pasos

/** Cómo se puede dar el segundo paso. */
export const secondFactorMethodSchema = z.enum(['totp', 'recovery', 'passkey'])
export type SecondFactorMethod = z.infer<typeof secondFactorMethodSchema>

/** Cómo entró la persona (queda en la sesión y en «Mis sesiones»). */
export const signInMethodSchema = z.enum([
	'password',
	'google',
	'passkey',
	'invitation',
	'password_reset'
])
export type SignInMethod = z.infer<typeof signInMethodSchema>

/** Lo que piden todos los logins para «Mis sesiones» (lo completa el BFF). */
const clientShape = {
	userAgent: z.string().max(400).optional(),
	ip: z.string().max(64).optional()
}

/** El primer paso salió bien y falta el segundo. Dura 5 minutos. */
export const secondFactorChallengeSchema = z.object({
	status: z.literal('second_factor'),
	/** Desafío de un solo uso; el BFF lo guarda en una cookie corta. */
	challenge: z.string().min(32),
	methods: z.array(secondFactorMethodSchema).min(1),
	expiresAt: z.iso.datetime()
})
export type SecondFactorChallenge = z.infer<typeof secondFactorChallengeSchema>

/** La sesión quedó creada (mismo cuerpo que `createSessionResponseSchema`). */
export const authenticatedSchema = createSessionResponseSchema.extend({
	status: z.literal('authenticated')
})
export type Authenticated = z.infer<typeof authenticatedSchema>

/**
 * Lo que responde todo login: `POST /internal/sessions` (mail y contraseña),
 * `/internal/sessions/google`, y los que activan una invitación.
 */
export const loginResultSchema = z.discriminatedUnion('status', [
	authenticatedSchema,
	secondFactorChallengeSchema
])
export type LoginResult = z.infer<typeof loginResultSchema>

/**
 * POST /internal/sessions/second-factor — segundo paso con el código de la
 * app (`totp`) o uno de recuperación (`recovery`, se gasta). Cinco errores
 * anulan el desafío. Responde `authenticatedSchema`.
 */
export const secondFactorRequestSchema = z.object({
	challenge: z.string().min(32),
	method: z.enum(['totp', 'recovery']),
	code: z.string().trim().min(6).max(20),
	...clientShape
})
export type SecondFactorRequest = z.infer<typeof secondFactorRequestSchema>

/**
 * POST /internal/sessions/second-factor/passkey/options — `{ challenge }` →
 * opciones para pedir una de SUS llaves. Después,
 * POST /internal/sessions/second-factor/passkey con la respuesta.
 */
export const secondFactorPasskeyOptionsRequestSchema = z.object({
	challenge: z.string().min(32)
})
export const passkeyOptionsResponseSchema = z.object({
	/** Id del desafío de WebAuthn (vuelve con la respuesta). */
	challengeId: z.uuid(),
	options: webauthnOptionsSchema
})
export type PasskeyOptionsResponse = z.infer<
	typeof passkeyOptionsResponseSchema
>
export const secondFactorPasskeyRequestSchema = z.object({
	challenge: z.string().min(32),
	challengeId: z.uuid(),
	response: passkeyAuthenticationResponseSchema,
	...clientShape
})

/**
 * POST /internal/sessions/passkey/options — `{}` → opciones para entrar sólo
 * con una llave (descubrible: el navegador ofrece las que tenga).
 * POST /internal/sessions/passkey — la respuesta; una llave ya cumple los dos
 * pasos. Responde `authenticatedSchema`.
 */
export const passkeyLoginRequestSchema = z.object({
	challengeId: z.uuid(),
	response: passkeyAuthenticationResponseSchema,
	...clientShape
})

/**
 * Lo que el BFF sabe de una cuenta de Google después del código + PKCE:
 * sólo se acepta con el mail verificado por Google.
 */
export const googleIdentitySchema = z.object({
	/** `sub` del id_token: no cambia aunque cambie el mail. */
	subject: z.string().min(1).max(255),
	email: z.email(),
	emailVerified: z.boolean()
})
export type GoogleIdentity = z.infer<typeof googleIdentitySchema>

/**
 * POST /internal/sessions/google — entra quien ya existe (activo) con ese
 * Google vinculado o con ese mail. Un invitado no entra por acá: activa con
 * su link. Dominio fuera de la lista: 403 `identity.google_not_allowed`.
 * Responde `loginResultSchema` (si tiene dos pasos, los pide).
 */
export const googleLoginRequestSchema = z.object({
	google: googleIdentitySchema,
	...clientShape
})

// ---------- Recuperar contraseña

/**
 * POST /internal/password-resets — «Olvidé mi contraseña». Responde 202
 * `{}` siempre (exista o no el mail): si es de alguien activo, le llega el
 * link (vence en 1 hora, un solo uso).
 */
export const requestPasswordResetSchema = z.object({
	email: z.email(),
	ip: z.string().max(64).optional()
})

/** POST /internal/password-resets/check — ¿sirve el link? (no lo gasta). */
export const tokenRequestSchema = z.object({
	token: z.string().min(32).max(200)
})
export const passwordResetCheckResponseSchema = z.object({
	email: z.email()
})

/**
 * POST /internal/password-resets/confirm — clave nueva. Gasta el link,
 * cierra TODAS las sesiones de la persona y desbloquea la cuenta. 204.
 */
export const confirmPasswordResetSchema = z.object({
	token: z.string().min(32).max(200),
	password: passwordSchema
})

// ---------- Invitaciones

/** POST /internal/invitations/check — para pintar «Activá tu cuenta». */
export const invitationCheckResponseSchema = z.object({
	email: z.email(),
	name: z.string(),
	organizationName: z.string(),
	expiresAt: z.iso.datetime()
})
export type InvitationCheck = z.infer<typeof invitationCheckResponseSchema>

/**
 * POST /internal/invitations/accept — activa con contraseña y entra.
 * POST /internal/invitations/accept/google — activa con Google (el mail
 * verificado tiene que ser el de la invitación) y entra.
 * POST /internal/invitations/passkey/options — `{ token }` → opciones para
 * crear la llave; POST /internal/invitations/accept/passkey activa con ella.
 * Todos responden `authenticatedSchema`.
 */
export const acceptInvitationSchema = z.object({
	token: z.string().min(32).max(200),
	password: passwordSchema,
	...clientShape
})
export const acceptInvitationGoogleSchema = z.object({
	token: z.string().min(32).max(200),
	google: googleIdentitySchema,
	...clientShape
})
export const passkeyNameSchema = z.string().trim().min(1).max(60)
export const acceptInvitationPasskeySchema = z.object({
	token: z.string().min(32).max(200),
	challengeId: z.uuid(),
	name: passkeyNameSchema,
	response: passkeyRegistrationResponseSchema,
	...clientShape
})

// ---------- Mi cuenta (la persona de la sesión)

export const passkeySchema = z.object({
	id: z.uuid(),
	name: passkeyNameSchema,
	createdAt: z.iso.datetime(),
	lastUsedAt: z.iso.datetime().nullable()
})
export type Passkey = z.infer<typeof passkeySchema>

/** GET /internal/me/security — cómo entra y qué tiene activo. */
export const accountSecuritySchema = z.object({
	/** El alta del usuario («Desde» en Mi cuenta). */
	createdAt: z.iso.datetime(),
	hasPassword: z.boolean(),
	/**
	 * El último cambio de contraseña (o cuándo la puso al activar la cuenta).
	 * `null` si no tiene contraseña (entra con Google o con una llave).
	 */
	passwordChangedAt: z.iso.datetime().nullable(),
	totpEnabled: z.boolean(),
	recoveryCodesLeft: z.number().int().min(0),
	google: z.object({ email: z.email() }).nullable(),
	passkeys: z.array(passkeySchema),
	/** Su rol pide dos pasos (config de la instancia). */
	secondFactorRequired: z.boolean(),
	/** Se puede entrar con Google en esta instancia. */
	googleAvailable: z.boolean()
})
export type AccountSecurity = z.infer<typeof accountSecuritySchema>

/**
 * POST /internal/me/password — cambia la propia. Con contraseña, pide la
 * actual. Cierra las demás sesiones (`token` = la de este pedido). 204.
 */
export const changePasswordSchema = z.object({
	token: z.string().min(32),
	currentPassword: z.string().max(200).optional(),
	newPassword: passwordSchema
})

/**
 * POST /internal/me/totp/setup — secreto nuevo (pendiente hasta confirmar).
 * Se muestra una sola vez como QR (`otpauthUrl`) y como texto.
 */
export const totpSetupResponseSchema = z.object({
	secret: z.string().min(16),
	otpauthUrl: z.string().startsWith('otpauth://totp/')
})
export type TotpSetup = z.infer<typeof totpSetupResponseSchema>

/** POST /internal/me/totp/enable — con un código de la app; vuelven 10 códigos de recuperación. */
export const enableTotpSchema = z.object({
	code: z
		.string()
		.trim()
		.regex(/^\d{6}$/)
})
export const recoveryCodesResponseSchema = z.object({
	/** Se muestran una sola vez; en la base, sólo su hash. */
	recoveryCodes: z.array(z.string()).length(10)
})

/**
 * Lo que confirma que es la persona (desactivar dos pasos, códigos nuevos):
 * la contraseña o, si entra sin contraseña, un código de la app.
 */
export const confirmIdentitySchema = z
	.object({
		password: z.string().max(200).optional(),
		code: z
			.string()
			.trim()
			.regex(/^\d{6}$/)
			.optional()
	})
	.refine(value => Boolean(value.password) || Boolean(value.code), {
		message: 'Hace falta la contraseña o un código de la app.',
		path: ['password']
	})

/** POST /internal/me/passkeys/options → `passkeyOptionsResponseSchema`. */
export const registerPasskeySchema = z.object({
	challengeId: z.uuid(),
	name: passkeyNameSchema,
	response: passkeyRegistrationResponseSchema
})
/** PATCH /internal/me/passkeys/:id */
export const renamePasskeySchema = z.object({ name: passkeyNameSchema })
export const passkeyResponseSchema = z.object({ passkey: passkeySchema })

/** POST /internal/me/google — vincula (el BFF ya hizo el OIDC). DELETE desvincula. */
export const linkGoogleSchema = z.object({ google: googleIdentitySchema })

/** Una sesión, para «Mis sesiones» o la ficha de un usuario. */
export const sessionInfoSchema = z.object({
	id: z.uuid(),
	createdAt: z.iso.datetime(),
	lastSeenAt: z.iso.datetime().nullable(),
	expiresAt: z.iso.datetime(),
	userAgent: z.string().nullable(),
	ip: z.string().nullable(),
	method: signInMethodSchema,
	/** La del pedido (sólo en «Mis sesiones»). */
	current: z.boolean()
})
export type SessionInfo = z.infer<typeof sessionInfoSchema>

/** POST /internal/me/sessions — `{ token }` (la del pedido, para marcarla). */
export const sessionsResponseSchema = z.object({
	sessions: z.array(sessionInfoSchema)
})
/** POST /internal/me/sessions/:id/revoke · /internal/me/sessions/revoke-others — `{ token }` */
export const revokedCountSchema = z.object({ revoked: z.number().int() })

// ---------- Usuarios (admin)

/**
 * Dos pasos de una persona: `active` los tiene (código o llave);
 * `missing` su rol los pide y no los activó; `unused` no los usa (y su rol
 * no los pide).
 */
export const secondFactorStateSchema = z.enum(['active', 'missing', 'unused'])
export type SecondFactorState = z.infer<typeof secondFactorStateSchema>

/** GET /internal/users — filtros acumulables (Y entre filtros, O dentro de uno). */
export const listUsersQuerySchema = z.object({
	q: z.string().trim().max(120).optional(),
	role: listParam(roleSchema),
	status: listParam(userStatusSchema),
	localId: listParam(z.string().min(1).max(60)),
	secondFactor: listParam(secondFactorStateSchema)
})
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>

/** Estado de la invitación de alguien que todavía no activó. */
export const invitationStateSchema = z.object({
	status: z.enum(['pending', 'expired', 'revoked']),
	sentAt: z.iso.datetime(),
	expiresAt: z.iso.datetime()
})

/** Un usuario en el listado de administración. */
export const userSummarySchema = userSchema.extend({
	lastLoginAt: z.iso.datetime().nullable(),
	/** Tiene dos pasos (código o llave de acceso). */
	secondFactor: z.boolean(),
	secondFactorState: secondFactorStateSchema,
	invitation: invitationStateSchema.nullable(),
	/** Bloqueado por intentos fallidos hasta esta hora. */
	lockedUntil: z.iso.datetime().nullable()
})
export type UserSummary = z.infer<typeof userSummarySchema>
export const listUserSummariesResponseSchema = z.object({
	users: z.array(userSummarySchema)
})

/** GET /internal/users/:id — la ficha. */
export const userDetailSchema = userSummarySchema.extend({
	security: z.object({
		hasPassword: z.boolean(),
		totpEnabled: z.boolean(),
		google: z.boolean(),
		passkeys: z.number().int().min(0)
	})
})
export type UserDetail = z.infer<typeof userDetailSchema>
export const userDetailResponseSchema = z.object({ user: userDetailSchema })

/** PATCH /internal/users/:id — nombre, rol y locales (el mail no cambia). */
export const updateUserSchema = z
	.object({
		name: z.string().trim().min(1).max(120).optional(),
		role: roleSchema.optional(),
		localIds: z.array(z.string().min(1)).optional()
	})
	.refine(value => Object.keys(value).length > 0, {
		message: 'No hay nada para cambiar.',
		path: ['_']
	})
export type UpdateUser = z.infer<typeof updateUserSchema>

/**
 * POST /internal/users/:id/disable · /enable — baja (cierra sus sesiones) y
 * alta. POST /internal/users/:id/invitation (reenviar: link nuevo, el
 * anterior deja de servir) · /invitation/revoke (anular).
 * POST /internal/users/:id/second-factor/reset — sólo superadmin: borra
 * código, códigos de recuperación y llaves. Todos responden la ficha.
 */
export const userIdParamSchema = z.uuid()

/** POST /internal/users/:id/sessions/:sessionId/revoke · /sessions/revoke-all */

/** Un evento de acceso de una persona (ficha → «Accesos»). */
export const accessEventSchema = z.object({
	id: z.uuid(),
	at: z.iso.datetime(),
	action: z.string(),
	/** «Inicio de sesión», «Cambio de contraseña»… */
	label: z.string(),
	/** Quién lo hizo, si no fue la persona misma (`null` = ella o un proceso). */
	actorName: z.string().nullable(),
	detail: z.record(z.string(), z.unknown()).nullable(),
	traceId: z.string().nullable()
})
export type AccessEvent = z.infer<typeof accessEventSchema>
/** GET /internal/users/:id/access — los últimos 100. */
export const accessEventsResponseSchema = z.object({
	events: z.array(accessEventSchema)
})

// ---------- Eventos

/** `identity.user.updated.v1` — rol, locales, estado (sin el mail). */
export const userUpdatedEventSchema = z.object({
	user: userSchema.omit({ email: true })
})

// ---------- Locales (para elegir los de una persona)

/** GET /internal/locals — los locales de la instancia (admin y superadmin). */
export const localSchema = z.object({ id: z.string().min(1), name: z.string() })
export type Local = z.infer<typeof localSchema>
export const listLocalsResponseSchema = z.object({
	locals: z.array(localSchema)
})
