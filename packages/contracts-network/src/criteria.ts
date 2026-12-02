import { z } from 'zod'

import { listParam } from '@henko-software/contracts-common'

import {
	actorRefSchema,
	historyEntrySchema,
	networkIdSchema,
	recordStatusSchema
} from './common.js'

/**
 * «Qué locales buscamos»: los criterios contra los que se juzga cada aviso
 * de alquiler que entra. Copia `QueBuscamos` del buscador, con una
 * diferencia: puede haber varios (una búsqueda para Capital, otra para el
 * interior), con nombre, y cada uno se prende o se apaga. Un aviso llega a
 * la bandeja si sirve para al menos uno de los activos.
 *
 * Plata en centavos. El peso del alquiler va en fracción (0,15 = 15 %).
 */
export const criteriaFieldsSchema = z.object({
	/** «Capital hasta $2,5 M». */
	name: z.string().trim().min(1).max(80),
	/** Apagado, no se usa para juzgar (y no se borra). */
	enabled: z.boolean(),
	/**
	 * Dónde vale: barrios o localidades separados por coma («Belgrano,
	 * Palermo»). Vacío = en todos lados. Se compara sin acentos contra la
	 * zona del aviso.
	 */
	areas: z.array(z.string().trim().min(1).max(80)).max(50),
	/** El techo de alquiler por mes (centavos). */
	maxRent: z.number().int().positive(),
	minAreaM2: z.number().int().min(0).max(5_000),
	gasRequired: z.boolean(),
	/** El puntaje mínimo para avisar. */
	minScore: z.number().int().min(0).max(100),
	/**
	 * Desde qué puntaje una esquina justifica pasarse del techo («excepto
	 * que sea una esquina superimportante»).
	 */
	exceptionalScore: z.number().int().min(0).max(100),
	/** Cuánto de la venta estimada se puede llevar el alquiler (0,01–0,5). */
	maxRentShare: z.number().min(0.01).max(0.5),
	/** Advertir cuando cae donde los locales propios ya se pisan. */
	warnOverlap: z.boolean()
})
export type CriteriaFields = z.infer<typeof criteriaFieldsSchema>

export const criteriaSchema = criteriaFieldsSchema.extend({
	id: networkIdSchema,
	status: recordStatusSchema,
	createdAt: z.iso.datetime(),
	createdBy: actorRefSchema,
	updatedAt: z.iso.datetime()
})
export type Criteria = z.infer<typeof criteriaSchema>

/** GET /internal/criteria?q=&statuses=&enabled= */
export const listCriteriaQuerySchema = z.object({
	q: z.string().trim().max(120).optional(),
	statuses: listParam(recordStatusSchema),
	enabled: listParam(z.enum(['true', 'false']))
})
export type ListCriteriaQuery = z.infer<typeof listCriteriaQuerySchema>

/** POST /internal/criteria · PUT /internal/criteria/:id */
export const createCriteriaRequestSchema = criteriaFieldsSchema.extend({
	id: networkIdSchema.optional()
})
export type CreateCriteriaRequest = z.input<typeof createCriteriaRequestSchema>
export const updateCriteriaRequestSchema = criteriaFieldsSchema

/** POST /internal/criteria/status: baja y recuperación. */
export const setCriteriaStatusRequestSchema = z.object({
	ids: z.array(networkIdSchema).min(1).max(100),
	status: recordStatusSchema
})

export const criteriaResponseSchema = z.object({ criteria: criteriaSchema })
export const listCriteriaResponseSchema = z.object({
	criteria: z.array(criteriaSchema)
})
export const criteriaDetailResponseSchema = z.object({
	criteria: criteriaSchema,
	history: z.array(historyEntrySchema)
})
