import { z } from 'zod'

import { listParam } from '@henko-software/contracts-common'

import {
	actorRefSchema,
	historyEntrySchema,
	isoDateSchema,
	networkIdSchema,
	recordStatusSchema,
	refIdSchema
} from './common.js'
import { currencySchema, pointSchema } from './openings.js'
import { ENERGY_KINDS, siteSchema } from './sites.js'

/**
 * La red: los locales Big Pizza abiertos, con su punto en el mapa. Es lo
 * que le falta al lugar de entrega del cliente franquiciado (contacts no
 * guarda latitud y longitud): network guarda el punto, la fecha de apertura
 * y la gente alrededor, y el cliente queda referido por id. Con esto se
 * arman «los Big Pizza cerca» y la franja de lo que factura un local.
 */

/**
 * Si el local está abierto, por abrir (anunciado, todavía no vende),
 * cerrado o en traspaso de un franquiciado a otro. Es otra pregunta que
 * «cómo vende» (`STORE_TIERS`): un local puede vender bien y estar en traspaso.
 */
export const OPERATING_STATUSES = [
	'open',
	'upcoming',
	'closed',
	'transfer'
] as const
export const operatingStatusSchema = z.enum(OPERATING_STATUSES)
export type OperatingStatus = z.infer<typeof operatingStatusSchema>

/** De dónde salió el local: a mano, importado (CSV/KML) o de un lugar convertido. */
export const STORE_ORIGINS = ['manual', 'imported', 'site'] as const

export const storeFieldsSchema = z.object({
	/** El cliente franquiciado (contacts). Uno por local; sin cliente todavía, `null`. */
	customerId: refIdSchema.nullable(),
	/** «Big Pizza Belgrano». */
	name: z.string().trim().min(1).max(80),
	/** «Av. Cabildo 2040, Belgrano». */
	address: z.string().trim().min(1).max(200),
	point: pointSchema,
	/** El día que abrió (los primeros seis meses no cuentan para la franja). Por abrir: `null`. */
	openedOn: isoDateSchema.nullable(),
	/**
	 * Venta al público por mes (centavos), cargada a mano. Si hay venta real
	 * por mes (`/internal/store-sales`), manda esa.
	 */
	publicMonthly: z.number().int().min(0).nullable(),
	operatingStatus: operatingStatusSchema.default('open'),
	locality: z.string().trim().max(120).nullable().default(null),
	province: z.string().trim().max(120).nullable().default(null),
	areaM2: z.number().int().positive().max(5_000).nullable().default(null),
	corner: z.boolean().nullable().default(null),
	energy: z.enum(ENERGY_KINDS).nullable().default(null),
	/** Quién lo opera (nombre), aunque todavía no sea cliente. */
	franchisee: z.string().trim().max(120).nullable().default(null),
	contact: z.string().trim().max(120).nullable().default(null),
	notes: z.string().max(2_000).default(''),
	/** Lo que paga por mes (centavos): el dato del alquiler de la zona. */
	rent: z.number().int().positive().nullable().default(null),
	rentCurrency: currencySchema.default('ARS'),
	/** Cuándo se cargó ese monto: en pesos, un número viejo miente. */
	rentAsOf: isoDateSchema.nullable().default(null),
	/** Cómo lo reconoce otro sistema o la planilla de donde se importó. */
	externalKey: z.string().trim().max(80).nullable().default(null)
})
export type StoreFields = z.infer<typeof storeFieldsSchema>

export const storeSchema = storeFieldsSchema.extend({
	id: networkIdSchema,
	/** Gente a menos de 8 cuadras (del adaptador de población, al guardarlo). */
	population: z.number().int().min(0).nullable(),
	status: recordStatusSchema,
	origin: z.enum(STORE_ORIGINS).default('manual'),
	/** El lugar del que salió («Convertir en local»). */
	siteId: networkIdSchema.nullable().default(null),
	createdAt: z.iso.datetime(),
	createdBy: actorRefSchema,
	updatedAt: z.iso.datetime()
})
export type Store = z.infer<typeof storeSchema>

/**
 * Cómo vende un local contra el resto de la red: tercio de arriba, del
 * medio o de abajo, por su venta relativa al promedio de la cadena de cada
 * mes (así no la mueve la inflación). Sin venta real: `noData`.
 */
export const STORE_TIERS = ['high', 'medium', 'low', 'noData'] as const
export const storeTierSchema = z.enum(STORE_TIERS)
export type StoreTier = z.infer<typeof storeTierSchema>

/** GET /internal/stores?q=&statuses=&operatingStatuses=&provinces=&tiers= — por nombre. */
export const listStoresQuerySchema = z.object({
	q: z.string().trim().max(120).optional(),
	statuses: listParam(recordStatusSchema),
	operatingStatuses: listParam(operatingStatusSchema),
	provinces: listParam(z.string().trim().min(1).max(120)),
	tiers: listParam(storeTierSchema)
})
export type ListStoresQuery = z.infer<typeof listStoresQuerySchema>

/** POST /internal/stores. Con `id` repetido no se duplica. */
export const createStoreRequestSchema = storeFieldsSchema.extend({
	id: networkIdSchema.optional()
})
export type CreateStoreRequest = z.input<typeof createStoreRequestSchema>

/** PUT /internal/stores/:id */
export const updateStoreRequestSchema = storeFieldsSchema

/** POST /internal/stores/status — baja y recuperación masivas. */
export const setStoresStatusRequestSchema = z.object({
	ids: z.array(networkIdSchema).min(1).max(500),
	status: recordStatusSchema
})

export const storeResponseSchema = z.object({ store: storeSchema })
export const listStoresResponseSchema = z.object({
	stores: z.array(storeSchema)
})
export const storeHistoryResponseSchema = z.object({
	history: z.array(historyEntrySchema)
})

// ---------- Cómo vende cada uno (venta real por mes)

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)

/** Un mes de venta de un local, como lo trae la ingesta (Ayres). */
export const storeMonthSalesSchema = z.object({
	storeId: networkIdSchema,
	/** `YYYY-MM`. */
	month: monthSchema,
	/** Venta al público del mes, en centavos. */
	netSales: z.number().int().min(0),
	/** Cuántos tickets (pedidos). */
	orders: z.number().int().min(0).nullable(),
	/** Cuántos días vendió: un mes de menos de 20 no cuenta. */
	days: z.number().int().min(0).max(31).nullable()
})
export type StoreMonthSales = z.infer<typeof storeMonthSalesSchema>

/** La venta por día de la semana (1 = lunes) y hora, en centavos. */
export const storeHourSalesSchema = z.object({
	storeId: networkIdSchema,
	weekday: z.number().int().min(1).max(7),
	hour: z.number().int().min(0).max(23),
	amount: z.number().int().min(0)
})

/**
 * Qué tipo de local es: ticket, pedidos, por dónde entra la venta y qué se
 * lleva (las categorías las pone quien carga, no el código).
 */
export const storeSalesProfileSchema = z.object({
	storeId: networkIdSchema,
	averageTicket: z.number().int().min(0).nullable(),
	ordersPerMonth: z.number().int().min(0).nullable(),
	deliveryPct: z.number().min(0).max(100).nullable(),
	cashPct: z.number().min(0).max(100).nullable(),
	mix: z
		.array(
			z.object({
				category: z.string().trim().min(1).max(60),
				pct: z.number().min(0).max(100)
			})
		)
		.max(30)
})
export type StoreSalesProfile = z.infer<typeof storeSalesProfileSchema>

/**
 * POST /internal/store-sales — la ingesta en lote (idempotente: un local y
 * un mes se pisan; la grilla y el perfil de un local se reemplazan).
 */
export const upsertStoreSalesRequestSchema = z.object({
	months: z.array(storeMonthSalesSchema).max(20_000).default([]),
	hours: z.array(storeHourSalesSchema).max(100_000).default([]),
	profiles: z.array(storeSalesProfileSchema).max(5_000).default([]),
	/** Cuándo los trajo la fuente (para decir «actualizado al…»). */
	fetchedAt: z.iso.datetime().optional()
})
export type UpsertStoreSalesRequest = z.input<
	typeof upsertStoreSalesRequestSchema
>
export const upsertStoreSalesResponseSchema = z.object({
	months: z.number().int().min(0),
	hours: z.number().int().min(0),
	profiles: z.number().int().min(0)
})

/** Cómo viene vendiendo un local (`GET /internal/stores/performance`). */
export const storePerformanceSchema = z.object({
	storeId: networkIdSchema,
	/** El último mes cerrado y completo, `YYYY-MM`. */
	lastMonth: monthSchema.nullable(),
	lastMonthSales: z.number().int().min(0).nullable(),
	/** Venta contra el promedio de la cadena (1 = el promedio), últimos 6 meses. */
	relativeIndex: z.number().min(0).nullable(),
	monthsOperating: z.number().int().min(0),
	percentile: z.number().int().min(0).max(100).nullable(),
	tier: storeTierSchema
})
export type StorePerformance = z.infer<typeof storePerformanceSchema>

/** Un mes de la cadena: el promedio por local (100 = el promedio de los meses mostrados). */
export const chainMonthSchema = z.object({
	month: monthSchema,
	/** Venta promedio por local del mes, en centavos. */
	average: z.number().int().min(0),
	/** Pedidos por local contra el promedio de los meses (100 = igual). */
	ordersIndex: z.number().nullable(),
	stores: z.number().int().min(0)
})
export type ChainMonth = z.infer<typeof chainMonthSchema>

export const storesPerformanceResponseSchema = z.object({
	performance: z.array(storePerformanceSchema),
	/** El índice de la cadena mes a mes (sin el mes en curso). */
	chain: z.array(chainMonthSchema),
	/** Cuándo se trajeron estos números y hasta qué mes llegan. */
	fetchedAt: z.iso.datetime().nullable(),
	lastMonth: monthSchema.nullable()
})

/** GET /internal/stores/:id/sales — la venta de un local, mes a mes, por hora y su perfil. */
export const storeSalesDetailResponseSchema = z.object({
	performance: storePerformanceSchema,
	months: z.array(
		storeMonthSalesSchema.omit({ storeId: true }).extend({
			/** Contra el promedio de la cadena ese mes (1 = igual); `null` si el mes no está completo. */
			relative: z.number().min(0).nullable()
		})
	),
	/** 7 filas (lunes a domingo) × 24 horas, en centavos; `null` sin datos. */
	hours: z
		.array(z.array(z.number().int().min(0)).length(24))
		.length(7)
		.nullable(),
	profile: storeSalesProfileSchema.omit({ storeId: true }).nullable()
})

// ---------- Traspasos

export const TRANSFER_STATUSES = ['inProgress', 'done', 'cancelled'] as const

/** Un local que pasa de un franquiciado a otro. Mientras dura, el local está `transfer`. */
export const storeTransferSchema = z.object({
	id: networkIdSchema,
	storeId: networkIdSchema,
	status: z.enum(TRANSFER_STATUSES),
	fromFranchisee: z.string().nullable(),
	fromCustomerId: z.string().nullable(),
	toFranchisee: z.string(),
	toCustomerId: z.string().nullable(),
	startedOn: isoDateSchema,
	/** El día que se concretó o se cayó. */
	closedOn: isoDateSchema.nullable(),
	note: z.string(),
	createdAt: z.iso.datetime(),
	createdBy: actorRefSchema
})
export type StoreTransfer = z.infer<typeof storeTransferSchema>

/** POST /internal/stores/:id/transfers */
export const startStoreTransferRequestSchema = z.object({
	toFranchisee: z.string().trim().min(1).max(120),
	toCustomerId: refIdSchema.nullable().default(null),
	startedOn: isoDateSchema,
	note: z.string().trim().max(500).default('')
})
export type StartStoreTransferRequest = z.input<
	typeof startStoreTransferRequestSchema
>

/** POST /internal/stores/:id/transfers/:transferId/close — se concretó o se cayó. */
export const closeStoreTransferRequestSchema = z.object({
	outcome: z.enum(['done', 'cancelled']),
	closedOn: isoDateSchema,
	note: z.string().trim().max(500).default('')
})
export type CloseStoreTransferRequest = z.input<
	typeof closeStoreTransferRequestSchema
>

export const storeTransferResponseSchema = z.object({
	transfer: storeTransferSchema
})
export const storeTransfersResponseSchema = z.object({
	transfers: z.array(storeTransferSchema)
})

// ---------- Importar locales (CSV o KML de Google My Maps)

/** Hasta 2 MB y 2.000 locales por archivo. */
export const IMPORT_MAX_BYTES = 2_000_000
export const IMPORT_MAX_ROWS = 2_000
/** Dos locales a menos de esto son el mismo cargado dos veces. */
export const IMPORT_DUPLICATE_M = 40

/** POST /internal/stores/import/preview — leer el archivo y ver qué va a entrar. */
export const importPreviewRequestSchema = z.object({
	fileName: z.string().trim().min(1).max(200),
	content: z.string().min(1).max(IMPORT_MAX_BYTES)
})

export const IMPORT_REVIEW_STATUSES = ['ok', 'unlocated', 'duplicate'] as const
export const IMPORT_REVIEW_REASONS = [
	/** No tiene dirección ni coordenadas. */
	'noAddress',
	/** El geocodificador no la encontró. */
	'notLocated',
	/** La clave ya está en la red. */
	'alreadyInNetwork',
	/** Ya hay un local de la red a menos de 40 m. */
	'nearExisting',
	/** Repite otra fila del archivo (`otherRow`). */
	'repeatsRow'
] as const

export const importRowSchema = z.object({
	/** El renglón del archivo. */
	row: z.number().int().min(1),
	externalKey: z.string().nullable(),
	name: z.string().nullable(),
	address: z.string().nullable(),
	locality: z.string().nullable(),
	province: z.string().nullable(),
	point: pointSchema.nullable(),
	/** Si el punto salió del geocodificador (y no del archivo). */
	geocoded: z.boolean(),
	/** `YYYY-MM-01` del mes de apertura. */
	openedOn: isoDateSchema.nullable(),
	areaM2: z.number().nullable(),
	corner: z.boolean().nullable(),
	franchisee: z.string().nullable(),
	operatingStatus: z.enum(['open', 'upcoming']),
	review: z.object({
		status: z.enum(IMPORT_REVIEW_STATUSES),
		reason: z.enum(IMPORT_REVIEW_REASONS).nullable(),
		otherRow: z.number().int().nullable()
	})
})
export type ImportRow = z.infer<typeof importRowSchema>

export const importPreviewResponseSchema = z.object({
	format: z.enum(['csv', 'kml']),
	rows: z.array(importRowSchema)
})

/**
 * POST /internal/stores/import — se confirman las filas `ok` de la vista
 * previa (con lo que la persona haya corregido). Se vuelven a revisar los
 * duplicados contra la red de ese momento.
 */
export const importStoresRequestSchema = z.object({
	rows: z
		.array(
			z.object({
				row: z.number().int().min(1),
				externalKey: z.string().trim().max(80).nullable(),
				name: z.string().trim().max(80).nullable(),
				address: z.string().trim().max(200).nullable(),
				locality: z.string().trim().max(120).nullable(),
				province: z.string().trim().max(120).nullable(),
				point: pointSchema,
				openedOn: isoDateSchema.nullable(),
				areaM2: z.number().int().positive().max(5_000).nullable(),
				corner: z.boolean().nullable(),
				franchisee: z.string().trim().max(120).nullable(),
				operatingStatus: z.enum(['open', 'upcoming'])
			})
		)
		.min(1)
		.max(IMPORT_MAX_ROWS)
})
export type ImportStoresRequest = z.input<typeof importStoresRequestSchema>

export const importStoresResponseSchema = z.object({
	created: z.array(storeSchema),
	skipped: z.array(
		z.object({
			row: z.number().int(),
			reason: z.enum(IMPORT_REVIEW_REASONS),
			otherRow: z.number().int().nullable()
		})
	)
})

// ---------- Convertir un lugar en local

/**
 * POST /internal/sites/:id/convert — el lugar que se consiguió pasa a la red
 * como local «por abrir», con su punto, metros, esquina y alquiler. El lugar
 * queda en «Nos lo quedamos» y apunta al local. Una sola vez por lugar.
 */
export const convertSiteRequestSchema = z.object({
	name: z.string().trim().min(1).max(80),
	customerId: refIdSchema.nullable().default(null),
	franchisee: z.string().trim().max(120).nullable().default(null),
	openedOn: isoDateSchema.nullable().default(null)
})
export type ConvertSiteRequest = z.input<typeof convertSiteRequestSchema>
export const convertSiteResponseSchema = z.object({
	site: siteSchema,
	store: storeSchema
})
