import { z } from 'zod'

import { networkIdSchema } from './common.js'
import { BRAND_KINDS, pointSchema } from './openings.js'
import { SITE_STATUSES } from './sites.js'
import { chainMonthSchema } from './stores.js'

/**
 * Lo que network calcula sobre la red entera: dónde los locales se sacan
 * clientes entre sí (zonas), dónde falta uno (oportunidades), el estudio de
 * una ciudad que no se conoce y el informe de la red. Viene de
 * `lib/canibalizacion.ts`, `lib/oportunidades.ts`, `lib/ciudad.ts` e
 * `lib/informe.ts` del buscador.
 */

/** Una forma para pintar en el mapa (GeoJSON, `[lon, lat]`). */
export const geometrySchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('Polygon'),
		coordinates: z.array(z.array(z.tuple([z.number(), z.number()])))
	}),
	z.object({
		type: z.literal('MultiPolygon'),
		coordinates: z.array(z.array(z.array(z.tuple([z.number(), z.number()]))))
	})
])
export type Geometry = z.infer<typeof geometrySchema>

// ---------- Dónde se pisan (canibalización por zonas)

/** Un local con cuánto de su zona (8 cuadras) comparte con otros propios. */
export const storeOverlapSchema = z.object({
	storeId: networkIdSchema,
	name: z.string(),
	point: pointSchema,
	monthly: z.number().int().min(0).nullable(),
	percentile: z.number().int().min(0).max(100).nullable(),
	/** De 0 a 1. */
	overlap: z.number().min(0).max(1),
	/** Cuántos propios tiene dentro de sus 8 cuadras. */
	neighbors: z.number().int().min(0),
	/** El propio más cerca, en metros. */
	nearest: z.number().int().min(0).nullable()
})
export type StoreOverlap = z.infer<typeof storeOverlapSchema>

/**
 * El veredicto de una zona, como lo pinta el equipo: «No abrir» (se pisan
 * y venden por debajo de la red), «Sólo con excepción» (se pisan pero la
 * zona aguanta) o sin problema. Lo decide la venta, no la distancia.
 */
export const ZONE_VERDICTS = ['blocked', 'exception', 'ok'] as const
export const zoneVerdictSchema = z.enum(ZONE_VERDICTS)
export type ZoneVerdict = z.infer<typeof zoneVerdictSchema>

export const ZONE_REASONS = [
	/** Menos de dos locales con venta: no alcanza para opinar. */
	'notEnoughData',
	'eatingEachOther',
	'crowdedButSelling',
	'crowdedAverage',
	'touchingEdges'
] as const

export const overlapZoneSchema = z.object({
	id: z.string(),
	/** El barrio porteño, o fuera de CABA el nombre de los locales sin la marca ni el número. */
	name: z.string(),
	kind: z.enum(['neighborhood', 'named']),
	stores: z.array(storeOverlapSchema),
	averageOverlap: z.number().min(0).max(1),
	medianSales: z.number().int().min(0).nullable(),
	/** Contra la mediana de la red, en tanto por uno (-0,2 = 20 % menos). */
	vsNetwork: z.number().nullable(),
	verdict: zoneVerdictSchema,
	reason: z.enum(ZONE_REASONS),
	/** Cuántos locales no tienen venta cargada. */
	withoutData: z.number().int().min(0),
	center: pointSchema,
	/** El barrio con sus límites, o el rectángulo de los locales más 8 cuadras. */
	geometry: geometrySchema
})
export type OverlapZone = z.infer<typeof overlapZoneSchema>

/** GET /internal/overlap-zones */
export const overlapZonesResponseSchema = z.object({
	stores: z.array(storeOverlapSchema),
	zones: z.array(overlapZoneSchema),
	networkMedian: z.number().int().min(0).nullable()
})

// ---------- Dónde falta un local

export const coverageSchema = z.object({
	/** Población urbana censada (2022). */
	population: z.number().int().min(0),
	/** La que vive a 8 cuadras o menos de un local. */
	covered: z.number().int().min(0),
	radius: z.number().int().min(0),
	byProvince: z.array(
		z.object({
			name: z.string(),
			population: z.number().int().min(0),
			covered: z.number().int().min(0)
		})
	)
})
export type Coverage = z.infer<typeof coverageSchema>

/** Un punto concreto donde un local nuevo tendría más gente a pie. Se analiza como cualquier dirección. */
export const emptyZoneSchema = z.object({
	id: z.string(),
	point: pointSchema,
	/** El partido, o los barrios de la comuna en CABA. */
	name: z.string(),
	province: z.string(),
	population: z.number().int().min(0),
	households: z.number().int().min(0),
	densityHa: z.number().min(0),
	nbiPct: z.number().nullable(),
	/** El propio más cerca, en metros. */
	nearestStore: z.number().int().min(0).nullable()
})
export type EmptyZone = z.infer<typeof emptyZoneSchema>

/** GET /internal/opportunities */
export const opportunitiesResponseSchema = z.object({
	zones: z.array(emptyZoneSchema),
	coverage: coverageSchema
})

// ---------- Estudio de una ciudad

export const DIRECTIONS = [
	'center',
	'n',
	'ne',
	'e',
	'se',
	's',
	'sw',
	'w',
	'nw'
] as const

export const cityZoneSchema = z.object({
	id: z.string(),
	point: pointSchema,
	/** Dónde queda contra el centro: «a 2 km al noroeste». */
	direction: z.enum(DIRECTIONS),
	fromCenter: z.number().int().min(0),
	population: z.number().int().min(0),
	households: z.number().int().min(0),
	densityHa: z.number().min(0),
	nbiPct: z.number().nullable(),
	nearestStore: z.number().int().min(0).nullable(),
	brandsNear: z.number().int().min(0)
})

export const cityStudySchema = z.object({
	name: z.string(),
	province: z.string(),
	department: z.string(),
	center: pointSchema,
	/** Hasta dónde llega la ciudad (donde dejan de aparecer manzanas). */
	radius: z.number().int().min(0),
	population: z.number().int().min(0),
	households: z.number().int().min(0),
	densityHa: z.number().min(0),
	wealth: z.object({
		/** Hogares con necesidades básicas insatisfechas, en %. */
		nbiPct: z.number(),
		countryNbiPct: z.number(),
		vsCountry: z.enum(['better', 'similar', 'worse'])
	}),
	commercialCenter: z
		.object({
			point: pointSchema,
			shops: z.number().int().min(0),
			fromCenter: z.number().int().min(0)
		})
		.nullable(),
	mainStreets: z.array(z.string()),
	brands: z.array(
		z.object({
			brandId: z.string(),
			name: z.string(),
			kind: z.enum(BRAND_KINDS),
			point: pointSchema,
			fromCenter: z.number().int().min(0)
		})
	),
	ownStores: z.number().int().min(0),
	zones: z.array(cityZoneSchema),
	/** El mapa no respondió: faltan marcas, centro comercial y calles. */
	surroundingsMissing: z.boolean()
})
export type CityStudy = z.infer<typeof cityStudySchema>

/** GET /internal/city-study?lat=&lon=&name= — `null` fuera del censo. */
export const cityStudyQuerySchema = z.object({
	lat: z.coerce.number().min(-90).max(90),
	lon: z.coerce.number().min(-180).max(180),
	name: z.string().trim().max(80).optional()
})
export const cityStudyResponseSchema = z.object({
	study: cityStudySchema.nullable()
})

// ---------- Informe de la red

export const hexagonSchema = z.object({
	point: pointSchema,
	population: z.number().int().min(0),
	covered: z.number().int().min(0)
})

export const networkReportSchema = z.object({
	statuses: z.object({
		open: z.number().int().min(0),
		upcoming: z.number().int().min(0),
		closed: z.number().int().min(0),
		transfer: z.number().int().min(0)
	}),
	coverage: coverageSchema,
	/** Las zonas con más gente y ningún local a 8 cuadras. */
	emptyZones: z.array(emptyZoneSchema),
	/** Cuántos lugares hay en cada estado. */
	funnel: z.record(z.enum(SITE_STATUSES), z.number().int().min(0)),
	/** Cada local contra el promedio de la cadena, mes a mes (1 = igual). */
	series: z.object({
		months: z.array(z.string()),
		byStore: z.array(
			z.object({
				storeId: networkIdSchema,
				values: z.array(z.number().nullable())
			})
		)
	}),
	/** La cadena mes a mes (promedio por local e índice de pedidos). */
	chain: z.array(chainMonthSchema),
	/** La cobertura del núcleo de la red en hexágonos iguales. */
	hexagons: z.object({
		radius: z.number().int().min(0),
		latRef: z.number(),
		cells: z.array(hexagonSchema)
	}),
	/** Pares de propios más cerca que el radio lejano de la configuración. */
	overlappingPairs: z.array(
		z.object({
			a: networkIdSchema,
			b: networkIdSchema,
			distance: z.number().int().min(0),
			critical: z.boolean()
		})
	),
	/** Cuántos abrieron cada mes (últimos 24, por la fecha de apertura). */
	openingsByMonth: z.array(
		z.object({ month: z.string(), count: z.number().int().min(0) })
	),
	salesFetchedAt: z.iso.datetime().nullable(),
	salesLastMonth: z.string().nullable()
})
export type NetworkReport = z.infer<typeof networkReportSchema>

/** GET /internal/network-report */
export const networkReportResponseSchema = z.object({
	report: networkReportSchema
})
