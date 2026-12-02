import { z } from 'zod'

import { pointSchema } from './openings.js'

/**
 * La IA de Aperturas: una conversación para preguntar por una dirección, un
 * barrio, un local de la red o una ciudad. El modelo no sabe nada de la red
 * de memoria: tiene herramientas (los casos de uso de network) y todo lo que
 * dice tiene que salir de haberlas llamado. Copia `lib/chat.ts` del
 * buscador. La conversación la manda la pantalla entera en cada pregunta;
 * el servidor no guarda nada entre llamadas.
 */

export const CHAT_ROLES = ['person', 'assistant'] as const

/** Cuántos turnos se aceptan de historia y cuánto puede tener cada uno. */
export const CHAT_MAX_TURNS = 20
export const CHAT_MAX_TEXT = 1_000

export const chatTurnSchema = z.object({
	role: z.enum(CHAT_ROLES),
	text: z.string().trim().min(1).max(CHAT_MAX_TEXT)
})
export type ChatTurn = z.infer<typeof chatTurnSchema>

/** POST /internal/assistant/answers — el último turno es la pregunta. */
export const chatRequestSchema = z.object({
	history: z
		.array(chatTurnSchema)
		.min(1)
		.max(CHAT_MAX_TURNS)
		.refine(turns => turns.at(-1)?.role === 'person', {
			message: 'El último turno tiene que ser la pregunta.'
		})
})
export type ChatRequest = z.infer<typeof chatRequestSchema>

export const MAP_MARKER_KINDS = ['own', 'competitor', 'zone', 'point'] as const

/** Un mapa para dibujar adentro de la conversación. */
export const chatMapSchema = z.object({
	kind: z.literal('map'),
	center: pointSchema,
	title: z.string(),
	/** Cuánto tiene que entrar en la vista (metros). Una esquina no es una ciudad. */
	rangeM: z.number().int().min(100).max(50_000),
	markers: z.array(
		z.object({
			point: pointSchema,
			name: z.string(),
			kind: z.enum(MAP_MARKER_KINDS),
			/** Corto: «3 cuadras», «1». */
			label: z.string().nullable()
		})
	)
})
export type ChatMap = z.infer<typeof chatMapSchema>

/** Los nombres de las herramientas, para mostrar qué consultó. */
export const ASSISTANT_TOOLS = [
	'search_address',
	'evaluate_address',
	'own_stores_near',
	'find_own_store',
	'store_sales',
	'rent_in_area',
	'show_on_map',
	'network_summary',
	'listings_summary'
] as const
export const assistantToolSchema = z.enum(ASSISTANT_TOOLS)
export type AssistantTool = z.infer<typeof assistantToolSchema>

export const chatAnswerSchema = z.object({
	text: z.string(),
	attachments: z.array(chatMapSchema),
	/**
	 * Qué herramientas usó. Va a la pantalla en chico: es lo que hace creíble
	 * el resto y lo que deja ver si contestó de memoria.
	 */
	consulted: z.array(assistantToolSchema),
	/** Qué lo contestó: `fake` en dev/tests, el modelo real si no. */
	engine: z.string()
})
export type ChatAnswer = z.infer<typeof chatAnswerSchema>

/** Los audios que graban los navegadores (iPhone mp4, Chrome webm, Firefox ogg). */
export const AUDIO_TYPES = [
	'audio/mp4',
	'audio/aac',
	'audio/mpeg',
	'audio/webm',
	'audio/ogg',
	'audio/wav'
] as const
/** Un minuto de audio son ~500 KB; 10 MB sobran. En base64, un tercio más. */
export const AUDIO_MAX_BYTES = 10 * 1024 * 1024
/** Menos que esto es un toque sin querer: no se manda a transcribir. */
export const AUDIO_MIN_BYTES = 1_200

/** POST /internal/assistant/transcriptions — el audio en base64. */
export const transcribeRequestSchema = z.object({
	mimeType: z.enum(AUDIO_TYPES),
	audioBase64: z
		.string()
		.min(Math.ceil((AUDIO_MIN_BYTES * 4) / 3))
		.max(Math.ceil((AUDIO_MAX_BYTES * 4) / 3) + 4)
})
export type TranscribeRequest = z.infer<typeof transcribeRequestSchema>
export const transcribeResponseSchema = z.object({ text: z.string() })

/** GET /internal/assistant/status — si hay IA y con qué modelo. */
export const assistantStatusSchema = z.object({
	chat: z.boolean(),
	audio: z.boolean(),
	engine: z.string()
})
export type AssistantStatus = z.infer<typeof assistantStatusSchema>
