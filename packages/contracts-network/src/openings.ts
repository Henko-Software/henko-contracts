import { z } from 'zod'

import { centsSchema, isoDateSchema, refIdSchema } from './common.js'

/**
 * Aperturas: evaluar una esquina para un local nuevo. Copia
 * `henko-web/apps/web/src/data/openings/schema.ts`. network junta el entorno
 * (gente, competencia, qué hay alrededor, los Big Pizza cerca) por sus
 * puertos y arma la ficha con las mismas reglas que `rules.ts` del front.
 */

export const pointSchema = z.object({
	lat: z.number().min(-90).max(90),
	lon: z.number().min(-180).max(180)
})
export type Point = z.infer<typeof pointSchema>

/** Una dirección que se puede evaluar (lo que devuelve el buscador). */
export const addressSchema = z.object({
	/** Lo pone network: `<proveedor>:<id>` (`georef:0201…`, `fake:…`). */
	id: z.string().trim().min(1).max(120),
	/** «Av. Cabildo 1900». */
	street: z.string(),
	/** Barrio o localidad: «Belgrano», «Rosario». */
	area: z.string(),
	city: z.string(),
	point: pointSchema
})
export type Address = z.infer<typeof addressSchema>

export const POI_KINDS = [
	'transit',
	'school',
	'health',
	'sports',
	'food',
	'shops',
	'competitor',
	'anchor',
	'landmark'
] as const
export const poiKindSchema = z.enum(POI_KINDS)
export type PoiKind = z.infer<typeof poiKindSchema>

export const POI_SUBTYPES = [
	'bus',
	'subway',
	'train',
	'primary',
	'secondary',
	'university',
	'hospital',
	'clinic',
	'club',
	'gym',
	'restaurant',
	'bar',
	'shop',
	'office',
	'pizzeria',
	'burger',
	'empanadas',
	'supermarket',
	'pharmacy',
	'mall',
	'square',
	'tram',
	'bus_station',
	'college',
	'cafe',
	'fast_food',
	'ice_cream',
	'bakery',
	'convenience',
	'department_store',
	'cinema',
	'theatre',
	'hotel',
	'museum',
	'pitch',
	'stadium',
	'park',
	'other'
] as const
export const poiSubtypeSchema = z.enum(POI_SUBTYPES)
export type PoiSubtype = z.infer<typeof poiSubtypeSchema>

export const poiSchema = z.object({
	id: z.string(),
	kind: poiKindSchema,
	subtype: poiSubtypeSchema,
	/** Metros desde el punto. */
	distance: z.number().min(0),
	/** Hacia dónde, en grados desde el norte (90 = este). */
	bearing: z.number().min(0).max(360),
	/** El nombre que tiene en el mapa, si lo tiene. */
	name: z.string().nullable().default(null),
	/** La marca conocida (`brands`), si es una: «mcdonalds». */
	brand: z.string().nullable().default(null),
	/** Dónde está, para el mapa (los viejos de la caché no lo traen). */
	point: pointSchema.nullable().default(null),
	/** La calle, cuando el mapa la trae. No se inventa. */
	street: z.string().nullable().default(null)
})
export type Poi = z.infer<typeof poiSchema>

/** Un Big Pizza de la red cerca del punto (es un cliente franquiciado). */
export const nearbyStoreSchema = z.object({
	customerId: z.string(),
	name: z.string(),
	address: z.string(),
	distance: z.number().min(0),
	bearing: z.number().min(0).max(360)
})
export type NearbyStore = z.infer<typeof nearbyStoreSchema>

export const POPULATION_SOURCES = ['census', 'buildings'] as const
export const populationSourceSchema = z.enum(POPULATION_SOURCES)
export type PopulationSource = z.infer<typeof populationSourceSchema>

export const zoneRentSchema = z.object({
	monthly: z.number().int().positive(),
	asOf: isoDateSchema,
	samples: z.number().int().positive()
})

export const CURRENCIES = ['ARS', 'USD'] as const
export const currencySchema = z.enum(CURRENCIES)
export type Currency = z.infer<typeof currencySchema>

/**
 * De dónde sale un dato de alquiler: lo que paga un local propio (`own`,
 * un contrato firmado), un lugar que fue a ver el equipo (`watched`) o un
 * aviso publicado (el portal). Lo firmado y lo que se pide hoy no se
 * promedian juntos en `bySource`: la diferencia es lo que interesa.
 */
export const RENT_SOURCES = [
	'own',
	'watched',
	'zonaprop',
	'argenprop',
	'mercadolibre',
	'mail',
	'other'
] as const
export const rentSourceSchema = z.enum(RENT_SOURCES)
export type RentSource = z.infer<typeof rentSourceSchema>

/** Hasta dónde hubo que ir para juntar datos: cerca, la localidad o la provincia. */
export const RENT_REACHES = ['near', 'locality', 'province'] as const

/**
 * El alquiler de la zona con todo su apoyo (como el buscador): en la moneda
 * que más datos tiene, la franja del 25 al 75 %, por metro cuando alcanza,
 * abierto por fuente y con los datos en los que se apoya.
 */
export const zoneRentDetailSchema = z.object({
	samples: z.number().int().positive(),
	/** De esos, cuántos son locales propios abiertos. */
	own: z.number().int().min(0),
	currency: currencySchema,
	typical: centsSchema,
	from: centsSchema,
	to: centsSchema,
	perM2: centsSchema.nullable(),
	reach: z.enum(RENT_REACHES),
	/** En cuadras, cuando el alcance es `near`. */
	blocks: z.number().int().nullable(),
	/** Cuántos meses tiene el dato más viejo que se usó. */
	oldestMonths: z.number().int().min(0).nullable(),
	bySource: z.array(
		z.object({
			source: rentSourceSchema,
			samples: z.number().int().positive(),
			typical: centsSchema,
			perM2: centsSchema.nullable()
		})
	),
	support: z.array(
		z.object({
			id: z.string(),
			kind: z.enum(['store', 'site']),
			source: rentSourceSchema,
			address: z.string().nullable(),
			locality: z.string().nullable(),
			monthly: centsSchema,
			areaM2: z.number().nullable(),
			distance: z.number().int().min(0).nullable()
		})
	)
})
export type ZoneRentDetail = z.infer<typeof zoneRentDetailSchema>

/** Lo que dice el censo por radio alrededor del punto (8 cuadras). */
export const censusSchema = z.object({
	households: z.number().int().min(0),
	dwellings: z.number().int().min(0),
	/** Hogares con necesidades básicas insatisfechas, en %. */
	nbiPct: z.number().min(0).max(100).nullable(),
	densityHa: z.number().min(0),
	/** Cuántos radios censales tocan el círculo. */
	tracts: z.number().int().min(0),
	/** Qué parte del círculo tiene radios censales, de 0 a 1. */
	coverage: z.number().min(0).max(1)
})
export type Census = z.infer<typeof censusSchema>

/**
 * Las marcas conocidas que importan al mirar una esquina. Si compite o es
 * un ancla (una marca grande que eligió esa esquina: señal de que pasa gente)
 * lo decide la configuración de la instancia (`competition.brands`).
 */
export const BRAND_ROLES = ['competitor', 'anchor'] as const
export const brandRoleSchema = z.enum(BRAND_ROLES)
export type BrandRole = z.infer<typeof brandRoleSchema>

export const BRAND_KINDS = [
	'pizzeria',
	'empanadas',
	'fast_food',
	'ice_cream',
	'cafe',
	'supermarket'
] as const

export const brandSchema = z.object({
	id: z.string(),
	name: z.string(),
	role: brandRoleSchema,
	kind: z.enum(BRAND_KINDS)
})
export type Brand = z.infer<typeof brandSchema>

/** Una marca que apareció alrededor: cuántas y a cuánto la más cerca. */
export const brandPresenceSchema = z.object({
	brandId: z.string(),
	name: z.string(),
	role: brandRoleSchema,
	count: z.number().int().positive(),
	nearest: z.number().int().min(0)
})
export type BrandPresence = z.infer<typeof brandPresenceSchema>

/**
 * «Qué hay alrededor» contestado con sí o no, en el orden en que se pregunta
 * de verdad (`lib/alrededor.ts` del buscador): competencia, marcas grandes y
 * después lo que trae gente. Todo dentro de las 8 cuadras, sin los propios.
 */
export const AROUND_KEYS = [
	'competition',
	'anchors',
	'transit',
	'schools',
	'health',
	'sports',
	'food',
	'shops'
] as const
export const aroundRowSchema = z.object({
	key: z.enum(AROUND_KEYS),
	count: z.number().int().min(0),
	/** Bueno, malo o flojo para el local (la competencia es al revés). */
	signal: z.enum(['good', 'bad', 'weak']),
	nearest: z
		.object({
			poiId: z.string(),
			name: z.string().nullable(),
			brand: z.string().nullable(),
			distance: z.number().int().min(0)
		})
		.nullable(),
	/** Los lugares, del más cerca al más lejos. */
	poiIds: z.array(z.string())
})
export type AroundRow = z.infer<typeof aroundRowSchema>

/**
 * Las capas de «qué hay alrededor» (`lib/evaluador-pasos.ts`): una consulta
 * al mapa por capa, así se ve en qué parte va.
 */
export const SURROUNDING_LAYERS = [
	'competition',
	'transit',
	'education',
	'leisure'
] as const
export const surroundingLayerSchema = z.enum(SURROUNDING_LAYERS)
export type SurroundingLayer = z.infer<typeof surroundingLayerSchema>

/** El entorno de un punto. No dice si el lugar sirve: eso lo dicen las reglas. */
export const surroundingsSchema = z.object({
	address: addressSchema,
	/** Gente que vive a menos de 8 cuadras. */
	population: z.number().int().min(0),
	populationSource: populationSourceSchema,
	pois: z.array(poiSchema),
	stores: z.array(nearbyStoreSchema),
	/** El mapa no respondió: falta parte de lo que hay alrededor. */
	incomplete: z.boolean(),
	/** Alquiler típico de la zona (centavos por mes), si hay datos. */
	rent: zoneRentSchema.nullable()
})
export type Surroundings = z.infer<typeof surroundingsSchema>

/**
 * Un local de la red parecido a este punto (gente, densidad, pobreza y
 * locales propios cerca). Ilustran la franja: no la definen.
 */
export const comparableSchema = z.object({
	storeId: z.string(),
	customerId: z.string().nullable(),
	name: z.string(),
	address: z.string(),
	/** Lo que vendió su último mes (centavos). */
	monthly: z.number().int().min(0),
	population: z.number().int().min(0),
	distance: z.number().int().min(0),
	/** Qué tan parecido es, de 0 a 100. */
	similarity: z.number().int().min(0).max(100)
})
export type Comparable = z.infer<typeof comparableSchema>

/** Lo que factura por mes un local de la red (venta al público, centavos). */
export const storeSalesSchema = z.object({
	customerId: z.string(),
	name: z.string(),
	point: pointSchema,
	monthly: z.number().int().min(0),
	/** Meses abierto: los primeros seis no cuentan para la franja. */
	months: z.number().int().min(0)
})
export type StoreSales = z.infer<typeof storeSalesSchema>

export const FACTOR_KEYS = [
	'population',
	'transit',
	'schools',
	'health',
	'sports',
	'buzz',
	'shops',
	'competition',
	'overlap'
] as const
export const factorKeySchema = z.enum(FACTOR_KEYS)
export type FactorKey = z.infer<typeof factorKeySchema>

export const factorSchema = z.object({
	key: factorKeySchema,
	/** Lo que suma (o resta, si es negativo). */
	points: z.number(),
	/** Lo más que puede sumar o restar. */
	cap: z.number(),
	count: z.number().int().min(0),
	nearest: z.number().min(0).nullable()
})
export type Factor = z.infer<typeof factorSchema>

/** La escala del veredicto, de mejor a peor. `missing`: faltan datos. */
export const VERDICTS = [
	'great',
	'good',
	'weak',
	'poor',
	'no',
	'missing'
] as const
export const verdictSchema = z.enum(VERDICTS)
export type Verdict = z.infer<typeof verdictSchema>

export const OVERLAP_LEVELS = ['critical', 'warning', 'clear'] as const
export type OverlapLevel = (typeof OVERLAP_LEVELS)[number]

export const BAND_SCOPES = ['amba', 'interior', 'network'] as const
export type BandScope = (typeof BAND_SCOPES)[number]

/** De dónde salió la venta de los locales que arman la franja. */
export const BAND_SOURCES = ['sales', 'estimate', 'mixed'] as const
export type BandSource = (typeof BAND_SOURCES)[number]

export const salesBandSchema = z.object({
	from: centsSchema,
	to: centsSchema,
	median: centsSchema,
	low: centsSchema,
	high: centsSchema,
	scope: z.enum(BAND_SCOPES),
	stores: z.number().int().min(0),
	examples: z.array(storeSalesSchema),
	/** Los más parecidos por censo, con su venta (sólo donde hay censo). */
	comparables: z.array(comparableSchema).default([]),
	/** En qué percentil de toda la red cae la mediana del ámbito. */
	percentile: z.number().int().min(0).max(100).nullable().default(null)
})
export type SalesBand = z.infer<typeof salesBandSchema>

export const RENT_LEVELS = ['comfortable', 'tight', 'heavy'] as const
export type RentLevel = (typeof RENT_LEVELS)[number]

export const TO_CHECK = [
	'rent',
	'oldRent',
	'population',
	'competitors',
	'overlap',
	'surroundings'
] as const

export const adviceSchema = z.object({
	pros: z.array(factorKeySchema),
	cons: z.array(factorKeySchema),
	toCheck: z.array(z.enum(TO_CHECK))
})
export type Advice = z.infer<typeof adviceSchema>

/** La ficha de un punto: lo que se ve en pantalla. */
export const evaluationSchema = surroundingsSchema.extend({
	factors: z.array(factorSchema),
	score: z.number().int().min(0).max(100),
	verdict: verdictSchema,
	overlap: z.object({
		level: z.enum(OVERLAP_LEVELS),
		store: nearbyStoreSchema.nullable()
	}),
	confidence: z.enum(['high', 'medium', 'low']),
	populationRank: z.number().int().min(0).max(100),
	band: salesBandSchema.nullable(),
	rentShare: z
		.object({ pct: z.number(), level: z.enum(RENT_LEVELS) })
		.nullable(),
	advice: adviceSchema,
	evaluatedAt: z.iso.datetime(),
	/** El censo por radio, donde lo hay. */
	census: censusSchema.nullable().default(null),
	/** «Qué hay alrededor», fila por fila. */
	around: z.array(aroundRowSchema).default([]),
	/** Las marcas conocidas que aparecieron, de la más cerca a la más lejos. */
	brands: z.array(brandPresenceSchema).default([]),
	/** El alquiler de la zona con su apoyo (ARS o USD). */
	rentDetail: zoneRentDetailSchema.nullable().default(null),
	/** Las capas del mapa que no llegaron (la ficha queda incompleta). */
	missingLayers: z.array(z.enum(SURROUNDING_LAYERS)).default([])
})
export type Evaluation = z.infer<typeof evaluationSchema>

/** GET /internal/addresses?q= : sin texto, las últimas evaluadas. */
export const searchAddressesQuerySchema = z.object({
	q: z.string().trim().max(120).optional()
})
export const searchAddressesResponseSchema = z.object({
	addresses: z.array(addressSchema)
})

/**
 * Lo que un local le compró a la central por mes (de sales), para cuando
 * no hay venta al público cargada. Lo trae quien llama (el BFF).
 */
export const customerSalesSchema = z.object({
	customerId: refIdSchema,
	/** Promedio mensual de los meses con venta, en centavos. */
	monthly: z.number().int().min(0),
	/** Cuántos meses con venta tiene. */
	months: z.number().int().min(0)
})
export type CustomerSales = z.infer<typeof customerSalesSchema>

/**
 * POST /internal/evaluations. La ficha de una dirección ya buscada. `sales`
 * es opcional: sin eso (o para los locales que no aparecen), la venta sale
 * del adaptador configurado. `fresh` salta la caché.
 */
export const evaluateRequestSchema = z.object({
	addressId: addressSchema.shape.id,
	sales: z.array(customerSalesSchema).max(5_000).optional(),
	fresh: z.boolean().optional()
})
export type EvaluateRequest = z.input<typeof evaluateRequestSchema>

export const evaluationResponseSchema = z.object({
	evaluation: evaluationSchema,
	/** De dónde salió la venta de la franja. */
	bandSource: z.enum(BAND_SOURCES).nullable()
})

/**
 * Los pasos del análisis, en el orden en que terminan de verdad (del más
 * rápido al más lento, como el buscador): la gente, los locales propios, su
 * venta y los comparables salen enseguida; «qué hay alrededor» es el largo.
 */
export const ANALYSIS_STEPS = [
	'population',
	'stores',
	'sales',
	'comparables',
	'surroundings',
	'score'
] as const
export const analysisStepSchema = z.enum(ANALYSIS_STEPS)
export type AnalysisStep = z.infer<typeof analysisStepSchema>

export const LAYER_STATUSES = ['searching', 'done', 'failed'] as const

/**
 * Un aviso del análisis en vivo. `POST /internal/evaluations/stream` manda
 * uno por línea (NDJSON); el BFF los pasa como eventos SSE con el mismo
 * `type` de nombre. El último es `result` o `error`.
 */
export const analysisEventSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('started'),
		address: addressSchema,
		/** Ya estaba en la caché: los pasos llegan todos juntos. */
		cached: z.boolean()
	}),
	z.object({ type: z.literal('step'), step: analysisStepSchema }),
	z.object({
		type: z.literal('layer'),
		layer: surroundingLayerSchema,
		status: z.enum(LAYER_STATUSES),
		/** Lo que trajo la capa (sólo con `done`), para ir pintándolo. */
		pois: z.array(poiSchema).default([])
	}),
	z.object({
		type: z.literal('result'),
		evaluation: evaluationSchema,
		bandSource: z.enum(BAND_SOURCES).nullable()
	}),
	z.object({
		type: z.literal('error'),
		error: z.object({
			key: z.string(),
			message: z.string(),
			status: z.number().int()
		})
	})
])
export type AnalysisEvent = z.infer<typeof analysisEventSchema>

/** GET /internal/addresses/reverse?lat=&lon= : el punto tocado en el mapa. */
export const reverseAddressQuerySchema = z.object({
	lat: z.coerce.number().min(-90).max(90),
	lon: z.coerce.number().min(-180).max(180)
})
export const addressResponseSchema = z.object({ address: addressSchema })

/** Una ciudad para estudiarla (Georef localidades). */
export const citySchema = z.object({
	name: z.string(),
	province: z.string(),
	department: z.string().nullable(),
	point: pointSchema
})
export type City = z.infer<typeof citySchema>

/** GET /internal/cities?q= */
export const searchCitiesQuerySchema = z.object({
	q: z.string().trim().min(3).max(80)
})
export const searchCitiesResponseSchema = z.object({
	cities: z.array(citySchema)
})

/** GET /internal/brands : el catálogo, con el rol que le da la configuración. */
export const listBrandsResponseSchema = z.object({
	brands: z.array(brandSchema)
})
