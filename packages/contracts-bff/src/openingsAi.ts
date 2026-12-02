import { z } from 'zod'

import {
	assistantStatusSchema,
	ayresCandidatesResponseSchema,
	ayresSyncRequestSchema,
	ayresSyncResponseSchema,
	chatAnswerSchema,
	chatRequestSchema,
	criteriaFieldsSchema,
	criteriaSchema,
	discardListingRequestSchema,
	ingestListingsRequestSchema,
	ingestListingsResponseSchema,
	linkAyresRequestSchema,
	listAlertsQuerySchema,
	listAlertsResponseSchema,
	listAyresLinksQuerySchema,
	listAyresLinksResponseSchema,
	listCriteriaQuerySchema,
	listingSchema,
	listListingsQuerySchema,
	readAlertsRequestSchema,
	transcribeRequestSchema,
	transcribeResponseSchema
} from '@henko-software/contracts-network'

import { historyEventSchema } from './admin/common.js'

/**
 * La IA de Aperturas (flag `openings.assistant`), los avisos de alquiler con
 * «qué locales buscamos» (flag `openings.listings`) y el emparejado con
 * Ayres (flag `openings.ayres`), armados con `network`. El BFF pone el
 * nombre de quien hizo cada cosa (vacío si fue un superadmin y quien mira no
 * lo es). Las rutas de máquina (`/api/machine/openings/*`) entran con el
 * token de servicio de la instancia, sin sesión.
 */

// ---------- La IA (flag `openings.assistant`)

/** GET /api/openings/assistant */
export const bffAssistantStatusResponseSchema = assistantStatusSchema
/** POST /api/openings/assistant/answers */
export const bffChatBodySchema = chatRequestSchema
export const bffChatResponseSchema = chatAnswerSchema
/** POST /api/openings/assistant/transcriptions (audio en base64) */
export const bffTranscribeBodySchema = transcribeRequestSchema
export const bffTranscribeResponseSchema = transcribeResponseSchema

// ---------- Qué locales buscamos (flag `openings.listings`)

export const bffCriteriaSchema = criteriaSchema
	.omit({ createdBy: true })
	.extend({ createdBy: z.string() })
export type BffCriteria = z.infer<typeof bffCriteriaSchema>

/** GET /api/openings/criteria?q=&statuses=&enabled= */
export const listBffCriteriaQuerySchema = listCriteriaQuerySchema
export const listBffCriteriaResponseSchema = z.object({
	criteria: z.array(bffCriteriaSchema)
})
/** POST /api/openings/criteria · PUT /api/openings/criteria/:id */
export const bffCriteriaBodySchema = criteriaFieldsSchema
export const bffCriteriaResponseSchema = z.object({
	criteria: bffCriteriaSchema
})
/** GET /api/openings/criteria/:id */
export const bffCriteriaDetailResponseSchema = z.object({
	criteria: bffCriteriaSchema,
	history: z.array(historyEventSchema)
})
/** POST /api/openings/criteria/status */
export const bffCriteriaStatusBodySchema = z.object({
	ids: z.array(z.uuid()).min(1).max(100),
	status: z.enum(['active', 'deleted'])
})

// ---------- Avisos de alquiler (flag `openings.listings`)

/** GET /api/openings/listings?q=&statuses=&sources=&from=&to= */
export const listBffListingsQuerySchema = listListingsQuerySchema
export const listBffListingsResponseSchema = z.object({
	listings: z.array(listingSchema)
})
export const bffListingResponseSchema = z.object({ listing: listingSchema })
/** POST /api/openings/listings — probar un aviso a mano (lo juzga igual). */
export const bffIngestListingsBodySchema = ingestListingsRequestSchema
export const bffIngestListingsResponseSchema = ingestListingsResponseSchema
/** POST /api/openings/listings/:id/discard */
export const bffDiscardListingBodySchema = discardListingRequestSchema
/** POST /api/openings/listings/:id/rejudge · POST /api/openings/listings/:id/site (sin cuerpo) */

/** GET /api/openings/alerts?unread= · POST /api/openings/alerts/read */
export const listBffAlertsQuerySchema = listAlertsQuerySchema
export const listBffAlertsResponseSchema = listAlertsResponseSchema
export const bffReadAlertsBodySchema = readAlertsRequestSchema

// ---------- Ayres (flag `openings.ayres`)

/** GET /api/openings/ayres?q=&linked= */
export const listBffAyresQuerySchema = listAyresLinksQuerySchema
export const listBffAyresResponseSchema = listAyresLinksResponseSchema
/** GET /api/openings/ayres/stores/:storeId */
export const bffAyresCandidatesResponseSchema = ayresCandidatesResponseSchema
/** PUT /api/openings/ayres/stores/:storeId */
export const bffAyresLinkBodySchema = linkAyresRequestSchema
/** POST /api/openings/ayres/sync */
export const bffAyresSyncBodySchema = ayresSyncRequestSchema
export const bffAyresSyncResponseSchema = ayresSyncResponseSchema

// ---------- Máquinas (token de servicio, sin sesión)

/**
 * POST /api/machine/openings/listings — n8n con las alertas de los
 * portales. `Authorization: Bearer <token de avisos de la instancia>`.
 */
export const machineIngestListingsBodySchema = ingestListingsRequestSchema
export const machineIngestListingsResponseSchema = ingestListingsResponseSchema
/** POST /api/machine/openings/ayres/sync — la ingesta diaria (cron). */
export const machineAyresSyncBodySchema = ayresSyncRequestSchema
export const machineAyresSyncResponseSchema = ayresSyncResponseSchema
