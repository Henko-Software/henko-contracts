import { z } from 'zod'

import { isoDateSchema, localIdSchema, posIdSchema } from './shared.js'

/**
 * Las cajas (`devices` de identity): se enrolan una vez con su secreto. Cada
 * una tiene su punto de venta CAEA propio (`fiscal`, `deviceId`) para que dos
 * cajas sin conexión nunca usen el mismo número.
 */

export const POS_DEVICE_STATUSES = ['active', 'revoked'] as const

export const posDeviceSchema = z.object({
	id: posIdSchema,
	name: z.string().min(1).max(80),
	localId: localIdSchema,
	status: z.enum(POS_DEVICE_STATUSES),
	/** Punto de venta CAEA de la caja. */
	caeaPointOfSale: z.number().int().min(1).max(99998),
	/** Punto de venta CAE del local, para cuando hay conexión. */
	caePointOfSale: z.number().int().min(1).max(99998),
	enrolledAt: z.iso.datetime()
})
export type PosDevice = z.infer<typeof posDeviceSchema>

/** POST /internal/devices — alta en `pos` de una caja recién enrolada en identity. */
export const enrollDeviceRequestSchema = z.object({
	id: posIdSchema,
	name: z.string().trim().min(1).max(80),
	localId: localIdSchema,
	/** El secreto que entregó identity; `pos` guarda sólo el hash. */
	secret: z.string().min(32).max(200)
})
export type EnrollDeviceRequest = z.infer<typeof enrollDeviceRequestSchema>
export const enrollDeviceResponseSchema = z.object({ device: posDeviceSchema })

/** Con qué se identifica la caja en cada pedido (lo pone el BFF, de la cookie). */
export const deviceCredentialsSchema = z.object({
	deviceId: posIdSchema,
	secret: z.string().min(32).max(200)
})
export type DeviceCredentials = z.infer<typeof deviceCredentialsSchema>

/** Un CAEA vigente o próximo, como lo guarda la caja para emitir sin internet. */
export const posCaeaSchema = z.object({
	code: z.string().regex(/^\d{14}$/),
	validFrom: isoDateSchema,
	validTo: isoDateSchema,
	/** Hasta cuándo se informa a ARCA lo emitido (8 días corridos después del fin). */
	reportDeadline: isoDateSchema
})
export type PosCaea = z.infer<typeof posCaeaSchema>

/** Los datos del emisor para el papel (RG 4291, QR). */
export const posIssuerSchema = z.object({
	cuit: z.string().regex(/^\d{11}$/),
	legalName: z.string().min(1).max(120)
})
export type PosIssuer = z.infer<typeof posIssuerSchema>

/** Último número usado por tipo de comprobante en el punto de venta CAEA de la caja. */
export const lastVoucherNumberSchema = z.object({
	voucherType: z.number().int().min(1),
	number: z.number().int().min(0)
})

/**
 * POST /internal/session — lo que la caja guarda antes de cortarse.
 * `offlineUntil`: hasta cuándo puede seguir operando sin volver a validarse;
 * pasado ese momento hay que conectarse.
 */
export const deviceSessionResponseSchema = z.object({
	device: posDeviceSchema,
	offlineUntil: z.iso.datetime(),
	/** Del vigente y el próximo, si ARCA ya lo dio. */
	caeas: z.array(posCaeaSchema),
	issuer: posIssuerSchema,
	lastNumbers: z.array(lastVoucherNumberSchema),
	/** Turno abierto en el servidor para esta caja, si lo hay. */
	openShiftId: posIdSchema.nullable(),
	serverAt: z.iso.datetime(),
	/**
	 * Clave de opiniones de esta caja (base64url): firma el QR del ticket
	 * (`<saleId>.<HMAC>`), también sin conexión. La deriva `pos` por caja;
	 * no sirve para nada más. Ver `@henko-software/contracts-reviews`.
	 */
	reviewKey: z.string().min(32).max(100).optional()
})
export type DeviceSessionResponse = z.infer<typeof deviceSessionResponseSchema>
