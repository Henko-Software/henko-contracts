import { z } from 'zod'

import {
	addressResponseSchema,
	addressSchema,
	analysisEventSchema,
	BAND_SOURCES,
	cityStudyQuerySchema,
	cityStudyResponseSchema,
	closeStoreTransferRequestSchema,
	convertSiteRequestSchema,
	evaluationSchema,
	importPreviewRequestSchema,
	importPreviewResponseSchema,
	importStoresRequestSchema,
	importStoresResponseSchema,
	listBrandsResponseSchema,
	listSitesQuerySchema,
	listStoresQuerySchema,
	moveSiteRequestSchema,
	networkConfigSchema,
	networkReportResponseSchema,
	opportunitiesResponseSchema,
	overlapZonesResponseSchema,
	reverseAddressQuerySchema,
	searchCitiesQuerySchema,
	searchCitiesResponseSchema,
	setSiteInterestRequestSchema,
	siteCreateSchema,
	siteFieldsSchema,
	siteSchema,
	siteStatusSchema,
	startStoreTransferRequestSchema,
	storeFieldsSchema,
	storeSalesDetailResponseSchema,
	storeSchema,
	storesPerformanceResponseSchema,
	storeTransferSchema,
	updateNetworkConfigRequestSchema
} from '@henko-software/contracts-network'

import { historyEventSchema } from './admin/common.js'

/**
 * Aperturas (`/openings`, flag `openings.evaluate`), Lugares
 * (`/openings/places`, flag `openings.places`) y la red de locales (flag
 * `openings.network`), armados con `network`. Las formas copian
 * `henko-web/apps/web/src/data/{openings,sites}/schema.ts`: el BFF pone el
 * nombre de quien hizo cada cosa (vacío si fue un superadmin y quien mira no
 * lo es) y, para la franja, lo que cada local le compró a la central
 * (sales).
 */

// ---------- Aperturas (flag `openings.evaluate`)

/** GET /api/openings/addresses?q= */
export const bffSearchAddressesQuerySchema = z.object({
	q: z.string().trim().max(120).optional()
})
export const bffAddressesResponseSchema = z.object({
	addresses: z.array(addressSchema)
})

/** GET /api/openings/evaluations/:addressId */
export const bffEvaluationResponseSchema = z.object({
	evaluation: evaluationSchema,
	/** De dónde salió la venta de la franja (`null`: sin franja). */
	bandSource: z.enum(BAND_SOURCES).nullable()
})

// ---------- Lugares (flag `openings.places`)

export const bffSiteSchema = siteSchema
	.omit({ createdBy: true, point: true, updatedAt: true })
	.extend({ createdBy: z.string() })
export type BffSite = z.infer<typeof bffSiteSchema>

export const bffSiteEventSchema = z.object({
	id: z.string(),
	at: z.iso.datetime(),
	user: z.string(),
	action: z.enum(['created', 'moved', 'updated', 'note']),
	from: siteStatusSchema.nullable(),
	to: siteStatusSchema.nullable(),
	detail: z.string().nullable()
})
export type BffSiteEvent = z.infer<typeof bffSiteEventSchema>

/** GET /api/sites?q=&status=&address= */
export const listBffSitesQuerySchema = listSitesQuerySchema
export const listBffSitesResponseSchema = z.object({
	sites: z.array(bffSiteSchema)
})
/** POST /api/sites */
export const bffCreateSiteBodySchema = siteCreateSchema
/** PUT /api/sites/:id */
export const bffUpdateSiteBodySchema = siteFieldsSchema
/** POST /api/sites/:id/move */
export const bffMoveSiteBodySchema = moveSiteRequestSchema
export const bffSiteResponseSchema = z.object({ site: bffSiteSchema })
/** GET /api/sites/:id/history */
export const bffSiteHistoryResponseSchema = z.object({
	history: z.array(bffSiteEventSchema)
})

// ---------- Red de locales (flag `openings`)

export const bffNetworkStoreSchema = storeSchema
	.omit({ createdBy: true })
	.extend({ createdBy: z.string() })
export type BffNetworkStore = z.infer<typeof bffNetworkStoreSchema>

/** GET /api/network/stores?q=&statuses= */
export const listBffNetworkStoresQuerySchema = listStoresQuerySchema
export const listBffNetworkStoresResponseSchema = z.object({
	stores: z.array(bffNetworkStoreSchema)
})
/** POST /api/network/stores · PUT /api/network/stores/:id */
export const bffNetworkStoreBodySchema = storeFieldsSchema
/** POST /api/network/stores/status */
export const bffNetworkStoresStatusBodySchema = z.object({
	ids: z.array(z.uuid()).min(1).max(500),
	status: z.enum(['active', 'deleted'])
})
export const bffNetworkStoreResponseSchema = z.object({
	store: bffNetworkStoreSchema
})
/** GET /api/network/stores/:id */
export const bffNetworkStoreDetailResponseSchema = z.object({
	store: bffNetworkStoreSchema,
	history: z.array(historyEventSchema)
})

// ---------- Aperturas 0.2: análisis en vivo, mapa, configuración y la red entera

/**
 * GET /api/openings/evaluations/:addressId/stream?fresh=1 — el análisis en
 * vivo como `text/event-stream`: cada evento SSE se llama como su `type`
 * (`started`, `step`, `layer`, `result`, `error`) y su `data` es el JSON de
 * `analysisEventSchema`. El último es `result` o `error`. Mismo flag y mismo
 * resultado que `GET /api/openings/evaluations/:addressId`.
 */
export const bffAnalysisEventSchema = analysisEventSchema
export const bffEvaluationStreamQuerySchema = z.object({
	/** `1`/`true`: salta la caché del mapa. */
	fresh: z.stringbool().optional()
})

/** GET /api/openings/addresses/reverse?lat=&lon= — el punto tocado en el mapa. */
export const bffReverseAddressQuerySchema = reverseAddressQuerySchema
export const bffAddressResponseSchema = addressResponseSchema

/** GET /api/openings/cities?q= — para el estudio de ciudad. */
export const bffSearchCitiesQuerySchema = searchCitiesQuerySchema
export const bffCitiesResponseSchema = searchCitiesResponseSchema

/** GET /api/openings/brands */
export const bffBrandsResponseSchema = listBrandsResponseSchema

/** GET /api/openings/config (flag `openings`) · PUT (flag `openings.settings`) */
export const bffNetworkConfigSchema = networkConfigSchema
	.omit({ updatedBy: true })
	.extend({ updatedBy: z.string().nullable() })
export type BffNetworkConfig = z.infer<typeof bffNetworkConfigSchema>
export const bffUpdateNetworkConfigBodySchema = updateNetworkConfigRequestSchema
export const bffNetworkConfigResponseSchema = z.object({
	config: bffNetworkConfigSchema
})

/** GET /api/openings/overlap-zones (flag `openings.zones`) */
export const bffOverlapZonesResponseSchema = overlapZonesResponseSchema
/** GET /api/openings/opportunities (flag `openings.opportunities`) */
export const bffOpportunitiesResponseSchema = opportunitiesResponseSchema
/** GET /api/openings/city-study?lat=&lon=&name= (flag `openings.opportunities`) */
export const bffCityStudyQuerySchema = cityStudyQuerySchema
export const bffCityStudyResponseSchema = cityStudyResponseSchema
/** GET /api/openings/report (flag `openings.report`) */
export const bffNetworkReportResponseSchema = networkReportResponseSchema

/** POST /api/sites/:id/interest */
export const bffSiteInterestBodySchema = setSiteInterestRequestSchema
/** POST /api/sites/:id/convert (flags `openings.places` y `openings.network`) */
export const bffConvertSiteBodySchema = convertSiteRequestSchema
export const bffConvertSiteResponseSchema = z.object({
	site: bffSiteSchema,
	store: bffNetworkStoreSchema
})

/** GET /api/network/stores/performance (flag `openings.network`) */
export const bffStoresPerformanceResponseSchema =
	storesPerformanceResponseSchema
/** GET /api/network/stores/:id/sales */
export const bffStoreSalesResponseSchema = storeSalesDetailResponseSchema

/** Traspasos: GET/POST /api/network/stores/:id/transfers · POST …/:transferId/close */
export const bffStoreTransferSchema = storeTransferSchema
	.omit({ createdBy: true })
	.extend({ createdBy: z.string() })
export type BffStoreTransfer = z.infer<typeof bffStoreTransferSchema>
export const bffStartTransferBodySchema = startStoreTransferRequestSchema
export const bffCloseTransferBodySchema = closeStoreTransferRequestSchema
export const bffStoreTransferResponseSchema = z.object({
	transfer: bffStoreTransferSchema
})
export const bffStoreTransfersResponseSchema = z.object({
	transfers: z.array(bffStoreTransferSchema)
})

/** POST /api/network/stores/import/preview · POST /api/network/stores/import */
export const bffImportPreviewBodySchema = importPreviewRequestSchema
export const bffImportPreviewResponseSchema = importPreviewResponseSchema
export const bffImportStoresBodySchema = importStoresRequestSchema
export const bffImportStoresResponseSchema = z.object({
	created: z.array(bffNetworkStoreSchema),
	skipped: importStoresResponseSchema.shape.skipped
})
