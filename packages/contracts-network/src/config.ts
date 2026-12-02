import { z } from 'zod'

import { actorRefSchema } from './common.js'

/**
 * La configuración de Aperturas de esta instancia: qué es la competencia,
 * cuánto pesa cada factor del puntaje y desde dónde dos locales propios se
 * pisan. En el buscador era la fila de `organizaciones`; Henko es una
 * instancia por cliente, así que es una sola, guardada en network, con
 * valores por defecto en `henko-network/src/domain/config.ts`.
 */

/** Claves y valores de OSM van adentro de la consulta: sólo letras, números, `_` y `:`. */
const osmTag = z.string().regex(/^[a-z0-9_:]{1,40}$/)

/** Una regex que se escribe en la configuración tiene que compilar. */
const regexSource = z
	.string()
	.max(200)
	.refine(
		source => {
			if (!source) return true
			try {
				new RegExp(source, 'i')
				return true
			} catch {
				return false
			}
		},
		{ message: 'No es una expresión regular válida.' }
	)

export const competitionConfigSchema = z.object({
	/** Qué etiquetas del mapa pueden ser competencia. */
	osm: z
		.array(z.object({ key: osmTag, values: z.array(osmTag).min(1).max(30) }))
		.max(20),
	/** Palabras (fragmentos de regex) que en el nombre marcan competencia. Vacío: todo lo que tenga esas etiquetas compite. */
	words: z.array(regexSource.pipe(z.string().min(1).max(60))).max(80),
	/** Cómo se reconoce un local propio por el nombre (no es competencia). */
	ownPattern: regexSource,
	/** Las marcas conocidas que compiten (`GET /internal/brands`); el resto son anclas. */
	brands: z.array(z.string().min(1).max(60)).max(80),
	/** Cómo se llama un competidor sin marca: «Pizzería de barrio». */
	label: z.string().trim().min(1).max(60),
	/** Qué es la competencia, en una frase, para la ayuda del puntaje. */
	description: z.string().trim().max(300)
})
export type CompetitionConfig = z.infer<typeof competitionConfigSchema>

/** El tope de cada factor del puntaje (las restas, en positivo). */
const weight = z.number().min(0).max(100)
export const scoreWeightsSchema = z.object({
	population: weight,
	transit: weight,
	schools: weight,
	health: weight,
	sports: weight,
	buzz: weight,
	shops: weight,
	competition: weight,
	overlap: weight
})
export type ScoreWeights = z.infer<typeof scoreWeightsSchema>

/** Hasta dónde dos locales propios se pisan fuerte (`near`) y en parte (`far`), en metros. */
export const overlapRadiiSchema = z
	.object({
		near: z.number().int().min(50).max(5_000),
		far: z.number().int().min(50).max(10_000)
	})
	.refine(radii => radii.far > radii.near, {
		path: ['far'],
		message: 'El radio lejano tiene que ser mayor que el cercano.'
	})
export type OverlapRadii = z.infer<typeof overlapRadiiSchema>

export const networkConfigFieldsSchema = z.object({
	/** Cómo se nombra un local propio en los mensajes: «Big Pizza». */
	chainName: z.string().trim().min(1).max(60),
	competition: competitionConfigSchema,
	weights: scoreWeightsSchema,
	overlap: overlapRadiiSchema
})
export type NetworkConfigFields = z.infer<typeof networkConfigFieldsSchema>

export const networkConfigSchema = networkConfigFieldsSchema.extend({
	/** `null`: nunca se guardó, son los valores por defecto. */
	updatedAt: z.iso.datetime().nullable(),
	updatedBy: actorRefSchema.nullable()
})
export type NetworkConfig = z.infer<typeof networkConfigSchema>

/** GET /internal/config · PUT /internal/config */
export const updateNetworkConfigRequestSchema = networkConfigFieldsSchema
export const networkConfigResponseSchema = z.object({
	config: networkConfigSchema
})
