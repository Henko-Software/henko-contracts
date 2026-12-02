import { z } from 'zod'

import {
	ingestFeedbackResponseSchema,
	submitFeedbackSchema
} from '@henko-software/contracts-console'
import {
	effectiveFlagsSchema,
	flagNodeSchema,
	setFlagRequestSchema
} from '@henko-software/contracts-flags'
import {
	createUserRequestSchema,
	deviceSchema,
	organizationSchema,
	registerDeviceRequestSchema,
	secondFactorMethodSchema,
	userSchema,
	viewAsRequestSchema,
	viewAsStateSchema
} from '@henko-software/contracts-identity'

export * from './admin/index.js'
export * from './auth.js'
export * from './loyalty.js'
export * from './network.js'
export * from './openingsAi.js'
export * from './people.js'
export * from './pos.js'
export * from './production.js'
export * from './purchasing.js'
export * from './reports.js'
export * from './reviews.js'
export * from './sales.js'
export * from './salesReports.js'
export * from './salesReturns.js'
export * from './stock.js'
export * from './treasury.js'

/**
 * Contrato de la API pública de `henko-bff` (la que usa `henko-web`). La
 * sesión va en una cookie `httpOnly` (`henko_session`); el front nunca ve el
 * token. Todas las rutas van bajo `/api`.
 *
 * Errores: siempre `{ error: { code, message, ref, details? } }`.
 */

export const SESSION_COOKIE = 'henko_session'

/** POST /api/auth/login */
export const loginRequestSchema = z.object({
	email: z.email(),
	password: z.string().min(1).max(200)
})
export type LoginRequest = z.infer<typeof loginRequestSchema>

/** El usuario como lo ve el front (sin nada interno). */
export const meSchema = userSchema.pick({
	id: true,
	email: true,
	name: true,
	role: true,
	localIds: true
})
export type Me = z.infer<typeof meSchema>

/**
 * GET /api/me — la sesión como la usa el front.
 *
 * - `user`: como quién se pinta la app. Sin «ver como», la persona real. Con
 *   «ver como» un rol, la persona real con el rol y los locales simulados;
 *   con «ver como» una persona concreta, esa persona. El menú, el Inicio y lo
 *   que se muestra salen de acá.
 * - `realUser`: quién está adentro de verdad (para la barra «Estás viendo
 *   como… · Volver a superadmin» y el menú de la cuenta).
 * - `organization`: la central de la instancia; `unit` es dónde está parado
 *   `user` («Casa central» o su local).
 * - `flags`: los flags efectivos de `user`, todas las claves, ya resueltos
 *   (el superadmin sin «ver como» los tiene todos en `true`). El front no
 *   recalcula: si `flags[clave]` es `false`, la sección no se muestra.
 * - `viewAs`: el «ver como» en curso, o `null`. Con `readOnly`, toda
 *   mutación responde 403 `bff.view_as_read_only`.
 */
export const meResponseSchema = z.object({
	user: meSchema,
	realUser: meSchema,
	organization: organizationSchema,
	flags: effectiveFlagsSchema,
	viewAs: viewAsStateSchema.nullable(),
	/**
	 * El rol pide dos pasos y la persona no tiene ninguno: el front la lleva a
	 * activarlos y el BFF sólo deja pasar `/api/me`, `/api/me/security`, lo de
	 * dos pasos y llaves, y el cierre de sesión.
	 */
	secondFactorSetupRequired: z.boolean().default(false)
})
export type MeResponse = z.infer<typeof meResponseSchema>

/**
 * POST /api/auth/login — mail y contraseña. Si la persona tiene dos pasos,
 * responde `{ status: 'second_factor', methods, expiresAt }` y deja el
 * desafío en la cookie `henko_login_challenge`; si no, el `/me` con
 * `status: 'authenticated'`. Lo mismo responden Google y el segundo paso.
 */
export const authenticatedResponseSchema = meResponseSchema.extend({
	status: z.literal('authenticated')
})
export const loginResponseSchema = z.discriminatedUnion('status', [
	authenticatedResponseSchema,
	z.object({
		status: z.literal('second_factor'),
		methods: z.array(secondFactorMethodSchema).min(1),
		expiresAt: z.iso.datetime()
	})
])
export type LoginResponse = z.infer<typeof loginResponseSchema>

/**
 * POST /api/me/view-as — un superadmin empieza (o cambia) a «ver como» un
 * rol, o un rol y una persona concreta (sólo lectura). Responde el `/me`
 * nuevo: el front invalida su sesión y pinta de nuevo donde estaba.
 * Otro rol: 403 `identity.view_as_forbidden`.
 *
 * DELETE /api/me/view-as — vuelve a superadmin (idempotente). Responde el
 * `/me` nuevo.
 */
export const viewAsBodySchema = viewAsRequestSchema
export const viewAsResultSchema = meResponseSchema

/**
 * GET /api/flags — el panel de flags en árbol (sólo superadmin real; si
 * no, 403). Cada nodo dice su valor propio o heredado, de qué capa sale, lo
 * que ven los usuarios y lo guardado en la base.
 *
 * PUT /api/flags/:key — `{ enabled: true | false | null }` (`null` = vuelve a
 * heredar). Queda auditado. Responde el árbol nuevo. Los demás usuarios lo
 * ven en hasta 30 s (la caché de sesiones del BFF).
 */
export const flagTreeResponseSchema = z.object({
	flags: z.array(flagNodeSchema)
})
export type FlagTreeResponse = z.infer<typeof flagTreeResponseSchema>
export const setFlagBodySchema = setFlagRequestSchema

/** POST /api/auth/logout — responde 204 y borra la cookie. */

/**
 * GET /api/users (ver `usersQuerySchema` y `userSummariesResultSchema` en
 * auth.ts) · POST /api/users (casa central): el alta manda la invitación por
 * mail; desde la app no se pone la contraseña de otro.
 */
export const usersResponseSchema = z.object({ users: z.array(userSchema) })
export const createUserBodySchema = createUserRequestSchema.omit({
	password: true
})
export const createUserResultSchema = z.object({ user: userSchema })

/** GET /api/devices · POST /api/devices · POST /api/devices/:id/revoke */
export const devicesResponseSchema = z.object({
	devices: z.array(deviceSchema)
})
export const registerDeviceBodySchema = registerDeviceRequestSchema
export const registerDeviceResultSchema = z.object({
	device: deviceSchema,
	secret: z.string()
})

/**
 * POST /api/feedback (con sesión) — el botón de feedback. El BFF suma quién
 * reporta y lo reenvía a la Henko Console. 202 si llegó; si la Console no
 * responde, 503 y el front lo guarda para reintentar con el mismo `id`.
 */
export const submitFeedbackBodySchema = submitFeedbackSchema
export const submitFeedbackResultSchema = ingestFeedbackResponseSchema

/** Errores propios del BFF que el front puede mirar por `code`. */
export const BFF_ERRORS = [
	'bff.too_many_attempts',
	'bff.login_unavailable',
	/** El segundo paso pendiente venció o no está (falta la cookie). */
	'bff.login_challenge_missing',
	/** La instancia no tiene Google configurado. */
	'bff.google_unavailable',
	/** Google no devolvió una cuenta válida (estado, código o mail sin verificar). */
	'bff.google_failed',
	'bff.feedback_unavailable',
	'bff.unsupported_media_type',
	'bff.payload_too_large',
	'bff.invalid_json',
	'bff.view_as_read_only',
	'bff.contacts_unavailable',
	'bff.fiscal_unavailable',
	'bff.fiscal_check_not_cuit',
	'bff.taxpayer_not_found',
	'bff.catalog_unavailable',
	/** No se da de baja una lista de precios que tienen clientes activos. */
	'bff.price_list_in_use',
	/** El BFF no tiene `SALES_URL`: Ventas no está configurado. */
	'bff.sales_unavailable',
	/** El BFF no tiene `PURCHASING_URL`: Compras no está configurado. */
	'bff.purchasing_unavailable',
	/** El BFF no tiene `TREASURY_URL`: Tesorería no está configurada. */
	'bff.treasury_unavailable',
	/** El BFF no tiene `STOCK_URL`: Stock no está configurado. */
	'bff.stock_unavailable',
	/** El BFF no tiene `PRODUCTION_URL`: Producción y Trazabilidad no están configuradas. */
	'bff.production_unavailable',
	/** El BFF no tiene `NETWORK_URL`: Aperturas y Lugares no están configurados. */
	'bff.network_unavailable',
	/** El BFF no tiene `PEOPLE_URL`: Empleados no está configurado. */
	'bff.people_unavailable',
	/** El BFF no tiene `REPORTING_URL`: el estado de resultados no está configurado. */
	'bff.reporting_unavailable',
	/** El BFF no tiene `LOYALTY_URL`: Puntos no está configurado. */
	'bff.loyalty_unavailable'
] as const
export type BffErrorKey = (typeof BFF_ERRORS)[number]

/**
 * Forma de todo error. En los de validación (`common.validation`),
 * `details.fields` trae el problema de cada campo, en castellano, por su
 * ruta (`email`, `items.0.price`; `_` = el pedido entero).
 */
export const errorBodySchema = z.object({
	error: z.object({
		code: z.string(),
		message: z.string(),
		ref: z.string(),
		details: z.record(z.string(), z.unknown()).optional()
	})
})
export type ErrorBody = z.infer<typeof errorBodySchema>
