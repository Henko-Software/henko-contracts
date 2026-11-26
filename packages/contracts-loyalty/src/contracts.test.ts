import { describe, expect, it } from 'vitest'

import {
	createMemberRequestSchema,
	discountFor,
	listMembersQuerySchema,
	normalizePhone,
	rewardAvailable,
	rewardInputSchema
} from './index.js'

const ID = '0192b0a1-7c00-7000-8000-0000000000e1'

describe('teléfono', () => {
	it('normaliza las formas de escribir el mismo número', () => {
		for (const raw of [
			'11 4567-8901',
			'+54 9 11 4567 8901',
			'011 4567-8901',
			'5491145678901'
		])
			expect(normalizePhone(raw)).toBe('1145678901')
	})

	it('pide consentimiento para el alta', () => {
		const base = {
			id: ID,
			phone: '1145678901',
			name: null,
			email: null,
			localId: null,
			channel: 'pos'
		}
		expect(createMemberRequestSchema.safeParse(base).success).toBe(false)
		expect(
			createMemberRequestSchema.safeParse({ ...base, consent: true }).success
		).toBe(true)
	})
})

describe('premios', () => {
	const reward = {
		audience: 'customer',
		name: 'Muzza gratis',
		description: null,
		kind: 'free_product',
		articleId: null,
		amountCents: null,
		percent: null,
		costPoints: 50,
		validFrom: null,
		validTo: null
	} as const

	it('un producto gratis necesita el artículo', () => {
		expect(rewardInputSchema.safeParse(reward).success).toBe(false)
		expect(
			rewardInputSchema.safeParse({ ...reward, articleId: 'A1' }).success
		).toBe(true)
	})

	it('vigencia y locales', () => {
		const r = {
			status: 'active' as const,
			validFrom: '2026-01-01',
			validTo: '2026-12-31',
			localIds: ['L1'] as string[]
		}
		expect(rewardAvailable(r, '2026-06-01', 'L1')).toBe(true)
		expect(rewardAvailable(r, '2026-06-01', 'L2')).toBe(false)
		expect(rewardAvailable(r, '2027-01-01', 'L1')).toBe(false)
	})

	it('el descuento nunca supera el subtotal', () => {
		expect(
			discountFor(
				{ kind: 'fixed_discount', amountCents: 500000, percent: null },
				300000,
				null
			)
		).toBe(300000)
		expect(
			discountFor(
				{ kind: 'percent_discount', amountCents: null, percent: 10 },
				123456,
				null
			)
		).toBe(12346)
		expect(
			discountFor(
				{ kind: 'free_product', amountCents: null, percent: null },
				900000,
				450000
			)
		).toBe(450000)
	})
})

describe('filtros', () => {
	it('acumulables en la query', () => {
		const q = listMembersQuerySchema.parse({
			localIds: 'L1,L2',
			balances: 'positive'
		})
		expect(q.localIds).toEqual(['L1', 'L2'])
		expect(q.limit).toBe(100)
	})
})
