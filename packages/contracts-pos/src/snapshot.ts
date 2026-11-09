import { z } from 'zod'

import { articleIdSchema, centsSchema, posVatRateSchema } from './shared.js'

/**
 * La foto del local: lo que la caja necesita para vender sin conexión
 * (productos y precios), con versión. El diferencial es por versión entera:
 * si la caja ya tiene la última, `unchanged: true` y no viaja nada más.
 */

export const posProductSchema = z.object({
	articleId: articleIdSchema,
	code: z.string().min(1).max(40),
	name: z.string().min(1).max(200),
	category: z.string().max(80).nullable(),
	/** Precio sin IVA, en centavos (puede traer fracción, como en catalog). */
	netCents: z.number().min(0),
	/** Con IVA, redondeado al centavo: lo que se cobra. */
	grossCents: centsSchema,
	vatRate: posVatRateSchema
})
export type PosProduct = z.infer<typeof posProductSchema>

export const posSnapshotSchema = z.object({
	/** Cambia cuando cambia algo de la foto (hash del contenido). */
	version: z.string().min(8).max(64),
	generatedAt: z.iso.datetime(),
	products: z.array(posProductSchema)
})
export type PosSnapshot = z.infer<typeof posSnapshotSchema>

export const snapshotRequestSchema = z.object({
	/** La versión que tiene la caja; si es la última no viaja la foto. */
	sinceVersion: z.string().max(64).nullable().default(null)
})

/** POST /internal/snapshot */
export const snapshotResponseSchema = z.discriminatedUnion('unchanged', [
	z.object({ unchanged: z.literal(true), version: z.string() }),
	z.object({ unchanged: z.literal(false), snapshot: posSnapshotSchema })
])
export type SnapshotResponse = z.infer<typeof snapshotResponseSchema>
