import { z } from 'zod'

import { centsSchema, networkIdSchema } from './common.js'

/**
 * Ayres: el sistema de ventas de los locales. Ahí cada local tiene otro
 * nombre, casi siempre más corto («MONSE 2» es «Big Pizza Montserrat 2»):
 * alguien que conoce los locales elige cuál es cuál una vez, y desde ahí la
 * ingesta diaria trae lo que vendió cada uno. Una sucursal no puede ser dos
 * locales: dos locales mostrando la misma venta es peor que uno sin datos.
 * Copia `app/api/ayres` y `EmparejarAyres.tsx` del buscador.
 */

/** Una sucursal tal como figura en Ayres. */
export const ayresBranchSchema = z.object({
	/** El número de sucursal en Ayres. */
	id: z.number().int().positive(),
	name: z.string(),
	/** Operando en Ayres (dada de baja = `false`). */
	open: z.boolean()
})
export type AyresBranch = z.infer<typeof ayresBranchSchema>

/** Una opción para emparejar un local, con lo que ayuda a elegir. */
export const ayresCandidateSchema = ayresBranchSchema.extend({
	/** El local que ya la tiene (nombre), o `null` si está libre. */
	takenBy: z.string().nullable(),
	/** Cuánto se parece al nombre del local (0–1,6; más es más parecido). */
	similarity: z.number().min(0)
})
export type AyresCandidate = z.infer<typeof ayresCandidateSchema>

/** GET /internal/ayres/stores/:storeId/candidates — las más parecidas primero. */
export const ayresCandidatesResponseSchema = z.object({
	store: z.object({
		id: networkIdSchema,
		name: z.string(),
		address: z.string()
	}),
	/** La sucursal elegida hoy (o `null`). */
	linked: z.number().int().positive().nullable(),
	candidates: z.array(ayresCandidateSchema)
})
export type AyresCandidatesResponse = z.infer<
	typeof ayresCandidatesResponseSchema
>

/**
 * PUT /internal/ayres/stores/:storeId/link — `branchId: null` saca el
 * vínculo. Cambiar o sacar el vínculo borra la venta traída de la sucursal
 * anterior: si no, conviven dos negocios sin que nada lo diga.
 */
export const linkAyresRequestSchema = z.object({
	branchId: z.number().int().positive().nullable()
})

/** Cómo está cada local de la red respecto de Ayres (la pantalla de emparejar). */
export const ayresLinkRowSchema = z.object({
	storeId: networkIdSchema,
	storeName: z.string(),
	storeAddress: z.string(),
	branchId: z.number().int().positive().nullable(),
	branchName: z.string().nullable(),
	/** Último mes con venta traída (`YYYY-MM`). */
	lastMonth: z.string().nullable(),
	/** La venta de ese mes, en centavos. */
	lastMonthSales: centsSchema.nullable()
})
export type AyresLinkRow = z.infer<typeof ayresLinkRowSchema>

/** GET /internal/ayres/links?linked=true|false&q= */
export const listAyresLinksQuerySchema = z.object({
	q: z.string().trim().max(120).optional(),
	linked: z.enum(['true', 'false']).optional()
})
export const listAyresLinksResponseSchema = z.object({
	rows: z.array(ayresLinkRowSchema),
	/** Cuándo corrió la última ingesta y cómo le fue. */
	lastSync: z
		.object({
			at: z.iso.datetime(),
			branches: z.number().int().min(0),
			days: z.number().int().min(0),
			ok: z.boolean(),
			error: z.string().nullable()
		})
		.nullable()
})

/** Lo que vendió una sucursal un día (lo que trae el adaptador de Ayres). */
export const ayresDailySaleSchema = z.object({
	branchId: z.number().int().positive(),
	day: z.iso.date(),
	/** Venta neta del día, en centavos. */
	amount: centsSchema,
	tickets: z.number().int().min(0)
})
export type AyresDailySale = z.infer<typeof ayresDailySaleSchema>

/**
 * POST /internal/ayres/sync — la ingesta diaria (la corre un proceso sin
 * persona, o un admin a mano). Trae las sucursales y la venta de los
 * últimos `days` días, idempotente: correrla dos veces el mismo día deja lo
 * mismo.
 */
export const ayresSyncRequestSchema = z.object({
	days: z.number().int().min(1).max(400).default(3)
})
export const ayresSyncResponseSchema = z.object({
	branches: z.number().int().min(0),
	/** Días de venta guardados (de sucursales vinculadas). */
	days: z.number().int().min(0),
	/** Sucursales con venta que no están vinculadas a ningún local. */
	unlinked: z.number().int().min(0)
})
export type AyresSyncResponse = z.infer<typeof ayresSyncResponseSchema>

/** La venta por mes de un local (de Ayres), para la franja y el chat. */
export const storeMonthlySalesSchema = z.object({
	storeId: networkIdSchema,
	/** `YYYY-MM`. */
	month: z.string().regex(/^\d{4}-\d{2}$/),
	amount: centsSchema,
	tickets: z.number().int().min(0),
	/** Días con venta ese mes (un mes a medias no es un mes). */
	days: z.number().int().min(0).max(31)
})
export type StoreMonthlySales = z.infer<typeof storeMonthlySalesSchema>
