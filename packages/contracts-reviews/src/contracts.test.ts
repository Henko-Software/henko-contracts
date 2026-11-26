import { describe, expect, it } from 'vitest'

import { reviewCreatedEventSchema } from './events.js'
import { submitReviewSchema } from './public.js'
import { listReviewsQuerySchema } from './reviews.js'
import { ticketTokenSchema } from './shared.js'

describe('reviews', () => {
	it('el token del ticket es la venta y una firma de 22 caracteres', () => {
		const sale = '01922222-1111-7000-8000-000000000001'
		expect(
			ticketTokenSchema.safeParse(`${sale}.abcdefghijklmnopqrstuv`).success
		).toBe(true)
		expect(ticketTokenSchema.safeParse(`${sale}.corta`).success).toBe(false)
	})

	it('un contacto sin consentimiento no pasa', () => {
		const contact = { name: 'Ana', email: 'ana@example.com', phone: null }
		expect(submitReviewSchema.safeParse({ stars: 2, contact }).success).toBe(
			false
		)
		expect(
			submitReviewSchema.safeParse({ stars: 2, contact, consent: true }).success
		).toBe(true)
		expect(submitReviewSchema.parse({ stars: 5 })).toMatchObject({
			aspects: {},
			comment: null,
			contact: null
		})
	})

	it('los filtros aceptan listas separadas por coma', () => {
		expect(
			listReviewsQuerySchema.parse({
				stars: '1,2',
				verified: 'true',
				aspects: 'food'
			})
		).toMatchObject({ stars: [1, 2], verified: [true], aspects: ['food'] })
	})

	it('el evento de alta lleva la venta y el cajero si es verificada', () => {
		expect(
			reviewCreatedEventSchema.safeParse({
				reviewId: '01922222-1111-7000-8000-000000000001',
				localId: 'loc-1',
				stars: 5,
				aspects: { service: 5 },
				source: 'ticket',
				verified: true,
				saleId: '01922222-1111-7000-8000-000000000002',
				cashierUserId: 'u-1',
				lowRating: false,
				createdAt: '2026-11-26T12:00:00.000Z'
			}).success
		).toBe(true)
	})
})
