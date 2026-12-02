import { z } from 'zod'

import { networkIdSchema, refIdSchema } from './common.js'
import { siteStatusSchema } from './sites.js'

/**
 * Eventos de network (stream `NETWORK`, por el outbox, con el id en
 * `Nats-Msg-Id`).
 */
export const NETWORK_EVENTS = {
	siteCreated: 'network.site.created.v1',
	siteUpdated: 'network.site.updated.v1',
	/** Pasó de estado. A «approved» es la señal para convertirlo en local. */
	siteMoved: 'network.site.moved.v1',
	storeChanged: 'network.store.changed.v1',
	/** Entró un aviso de alquiler que sirve (novedad en la bandeja). */
	listingMatched: 'network.listing.matched.v1',
	/** La ingesta de Ayres guardó venta nueva por local. */
	storeSalesSynced: 'network.store_sales.synced.v1',
	/** Un lugar pasó a ser un local de la red. */
	siteConverted: 'network.site.converted.v1',
	/** Empezó, se concretó o se cayó el traspaso de un local. */
	storeTransferred: 'network.store.transferred.v1',
	/** Cambió la configuración de Aperturas (competencia, pesos, radios). */
	configChanged: 'network.config.changed.v1'
} as const

export const siteEventPayloadSchema = z.object({
	site: z.object({
		id: networkIdSchema,
		addressId: z.string(),
		street: z.string(),
		status: siteStatusSchema
	}),
	from: siteStatusSchema.nullable(),
	note: z.string().nullable()
})
export type SiteEventPayload = z.infer<typeof siteEventPayloadSchema>

export const storeChangedEventSchema = z.object({
	store: z.object({
		id: networkIdSchema,
		/** Un local importado o por abrir puede no tener cliente todavía. */
		customerId: refIdSchema.nullable(),
		status: z.enum(['active', 'deleted'])
	})
})

export const listingMatchedEventSchema = z.object({
	listing: z.object({
		id: networkIdSchema,
		address: z.string(),
		rent: z.number().int().nullable(),
		score: z.number().int().nullable()
	}),
	criteriaId: networkIdSchema.nullable(),
	alertId: networkIdSchema
})
export type ListingMatchedEvent = z.infer<typeof listingMatchedEventSchema>

export const storeSalesSyncedEventSchema = z.object({
	months: z.array(
		z.object({
			storeId: networkIdSchema,
			month: z.string(),
			amount: z.number().int()
		})
	)
})

export const siteConvertedEventSchema = z.object({
	siteId: networkIdSchema,
	storeId: networkIdSchema
})

export const storeTransferredEventSchema = z.object({
	storeId: networkIdSchema,
	transferId: networkIdSchema,
	status: z.enum(['inProgress', 'done', 'cancelled']),
	toCustomerId: z.string().nullable()
})

export const configChangedEventSchema = z.object({
	changed: z.array(z.enum(['chainName', 'competition', 'weights', 'overlap']))
})
