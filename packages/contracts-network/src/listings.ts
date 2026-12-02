import { z } from 'zod'

import { listParam } from '@henko-software/contracts-common'

import { isoDateSchema, networkIdSchema } from './common.js'
import { addressSchema, pointSchema, VERDICTS } from './openings.js'

/**
 * Avisos de alquiler que entran por una máquina (n8n con las alertas de los
 * portales). Cada uno se juzga contra los criterios activos antes de
 * molestar a nadie: entra, se ubica, se evalúa igual que si alguien lo
 * hubiera buscado, y recién si sirve queda una novedad en la bandeja. Lo que
 * no sirve se guarda igual, con el motivo: sin eso nadie distingue «no hay
 * nada» de «el filtro está mal puesto». Copia `lib/avisos.ts` del buscador.
 */

export const LISTING_SOURCES = [
	'mercadolibre',
	'zonaprop',
	'argenprop',
	'mail',
	'manual',
	'other'
] as const
export const listingSourceSchema = z.enum(LISTING_SOURCES)

/** Lo que manda la máquina por cada aviso. */
export const incomingListingSchema = z.object({
	source: listingSourceSchema,
	/** El id del portal: el mismo aviso reenviado actualiza, no duplica. */
	externalId: z.string().trim().min(1).max(120).nullable().default(null),
	url: z.url().max(500).nullable().default(null),
	/** «Av. Cabildo 1404, Belgrano». */
	address: z.string().trim().min(3).max(200),
	/** Si el portal las da, no se geocodifica. */
	point: pointSchema.nullable().default(null),
	/** Lo que piden por mes, en centavos de pesos. */
	rent: z.number().int().positive().nullable().default(null),
	areaM2: z.number().int().positive().max(5_000).nullable().default(null),
	gas: z.boolean().nullable().default(null),
	publishedOn: isoDateSchema.nullable().default(null),
	notes: z.string().trim().max(1_000).nullable().default(null)
})
export type IncomingListing = z.infer<typeof incomingListingSchema>

/**
 * POST /internal/listings: de a uno o una tanda (una alerta trae varios).
 * `survey: true` es el barrido de precios: se ubica y se anota, sin juzgar
 * ni avisar (sirve para saber cuánto se paga en la zona).
 */
export const ingestListingsRequestSchema = z.object({
	listings: z.array(incomingListingSchema).min(1).max(50),
	survey: z.boolean().default(false)
})
export type IngestListingsRequest = z.input<typeof ingestListingsRequestSchema>

/** `possible`: sirve, alguien tiene que mirarlo. `surveyed`: sólo precio. */
export const LISTING_STATUSES = [
	'possible',
	'discarded',
	'surveyed',
	'unlocated'
] as const
export const listingStatusSchema = z.enum(LISTING_STATUSES)
export type ListingStatus = z.infer<typeof listingStatusSchema>

/** Qué decidió el sistema con un aviso, contra qué criterio y por qué. */
export const listingVerdictSchema = z.object({
	notify: z.boolean(),
	/** Una frase que se entiende sin contexto. */
	reason: z.string(),
	/** Lo que hay que saber antes de ir (un local propio cerca, sin puntaje). */
	warnings: z.array(z.string()),
	/** El criterio por el que entró (o el más cercano a entrar). */
	criteriaId: networkIdSchema.nullable(),
	criteriaName: z.string().nullable(),
	/** Pide más que el techo pero la esquina lo justifica. */
	overBudget: z.boolean(),
	score: z.number().int().min(0).max(100).nullable(),
	verdict: z.enum(VERDICTS).nullable(),
	/** Lo que factura un local de la zona (mediana de la franja, centavos). */
	expectedSales: z.number().int().min(0).nullable(),
	/** Cuánto se llevaría el alquiler de esa venta (fracción). */
	rentShare: z.number().min(0).nullable()
})
export type ListingVerdict = z.infer<typeof listingVerdictSchema>

export const listingSchema = z.object({
	id: networkIdSchema,
	source: listingSourceSchema,
	externalId: z.string().nullable(),
	url: z.string().nullable(),
	address: z.string(),
	/** La dirección ubicada, para abrir su ficha o guardarla como lugar. */
	located: addressSchema.nullable(),
	rent: z.number().int().nullable(),
	areaM2: z.number().int().nullable(),
	gas: z.boolean().nullable(),
	publishedOn: isoDateSchema.nullable(),
	notes: z.string().nullable(),
	status: listingStatusSchema,
	verdict: listingVerdictSchema.nullable(),
	/** Si ya se guardó como lugar. */
	siteId: networkIdSchema.nullable(),
	receivedAt: z.iso.datetime(),
	judgedAt: z.iso.datetime().nullable()
})
export type Listing = z.infer<typeof listingSchema>

/** El resultado de cada aviso de la tanda, en el mismo orden. */
export const ingestResultSchema = z.discriminatedUnion('ok', [
	z.object({ ok: z.literal(true), listing: listingSchema }),
	z.object({ ok: z.literal(false), address: z.string(), error: z.string() })
])
export const ingestListingsResponseSchema = z.object({
	received: z.number().int().min(0),
	notified: z.number().int().min(0),
	results: z.array(ingestResultSchema)
})
export type IngestListingsResponse = z.infer<
	typeof ingestListingsResponseSchema
>

/** GET /internal/listings?q=&statuses=&sources=&from=&to= */
export const listListingsQuerySchema = z.object({
	q: z.string().trim().max(120).optional(),
	statuses: listParam(listingStatusSchema),
	sources: listParam(listingSourceSchema),
	from: isoDateSchema.optional(),
	to: isoDateSchema.optional()
})
export type ListListingsQuery = z.infer<typeof listListingsQuerySchema>
export const listListingsResponseSchema = z.object({
	listings: z.array(listingSchema)
})
export const listingResponseSchema = z.object({ listing: listingSchema })

// POST /internal/listings/:id/rejudge: volver a juzgarlo con los criterios
// de hoy (por ejemplo después de cambiar el techo). Sin cuerpo.

/**
 * POST /internal/listings/:id/discard: «No sirve» a mano, con motivo. Lo
 * que alguien decidió vale más que lo que decidió el sistema.
 */
export const discardListingRequestSchema = z.object({
	reason: z.string().trim().min(1).max(500)
})

// ---------- Novedades (avisos in-app; Henko todavía no tiene push)

/**
 * Una novedad: un aviso que sirvió. Queda en la bandeja hasta que alguien
 * la marca como vista. Son de la instancia (las ve todo el que ve
 * Aperturas); «vista» la marca cualquiera.
 */
export const listingAlertSchema = z.object({
	id: networkIdSchema,
	listingId: networkIdSchema,
	title: z.string(),
	body: z.string(),
	createdAt: z.iso.datetime(),
	readAt: z.iso.datetime().nullable()
})
export type ListingAlert = z.infer<typeof listingAlertSchema>

/** GET /internal/listing-alerts?unread=true */
export const listAlertsQuerySchema = z.object({
	unread: z.enum(['true', 'false']).optional()
})
export const listAlertsResponseSchema = z.object({
	alerts: z.array(listingAlertSchema),
	unread: z.number().int().min(0)
})
/** POST /internal/listing-alerts/read: `ids` vacío = todas. */
export const readAlertsRequestSchema = z.object({
	ids: z.array(networkIdSchema).max(200)
})
