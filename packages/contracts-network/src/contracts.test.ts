import { describe, expect, it } from 'vitest'

import {
	chatRequestSchema,
	criteriaFieldsSchema,
	evaluateRequestSchema,
	ingestListingsRequestSchema,
	linkAyresRequestSchema,
	listSitesQuerySchema,
	moveSiteRequestSchema
} from './index.js'

describe('contrato de network', () => {
	it('«No sirve» pide el motivo; los demás pasos no', () => {
		expect(
			moveSiteRequestSchema.safeParse({ status: 'discarded' }).success
		).toBe(false)
		expect(
			moveSiteRequestSchema.safeParse({ status: 'discarded', note: 'Chico' })
				.success
		).toBe(true)
		expect(moveSiteRequestSchema.safeParse({ status: 'visited' }).success).toBe(
			true
		)
	})

	it('los estados del listado viajan separados por coma', () => {
		expect(
			listSitesQuerySchema.parse({ status: 'watching,visited' }).status
		).toEqual(['watching', 'visited'])
	})

	it('la venta de los locales es opcional y en centavos enteros', () => {
		expect(
			evaluateRequestSchema.safeParse({ addressId: 'fake:1' }).success
		).toBe(true)
		expect(
			evaluateRequestSchema.safeParse({
				addressId: 'fake:1',
				sales: [{ customerId: 'c', monthly: 10.5, months: 3 }]
			}).success
		).toBe(false)
	})
})

describe('IA, criterios, avisos y Ayres', () => {
	it('el chat termina en una pregunta de la persona', () => {
		expect(
			chatRequestSchema.safeParse({
				history: [{ role: 'person', text: '¿Conviene Cabildo 1404?' }]
			}).success
		).toBe(true)
		expect(
			chatRequestSchema.safeParse({
				history: [
					{ role: 'person', text: 'hola' },
					{ role: 'assistant', text: 'hola' }
				]
			}).success
		).toBe(false)
	})

	it('un aviso de alquiler sólo exige fuente y dirección', () => {
		const parsed = ingestListingsRequestSchema.parse({
			listings: [{ source: 'zonaprop', address: 'Av. Cabildo 1404' }]
		})
		expect(parsed.survey).toBe(false)
		expect(parsed.listings[0]?.rent).toBeNull()
	})

	it('el peso del alquiler va en fracción, entre 1 % y 50 %', () => {
		const base = {
			name: 'Capital',
			enabled: true,
			areas: [],
			maxRent: 250_000_000,
			minAreaM2: 20,
			gasRequired: false,
			minScore: 55,
			exceptionalScore: 78,
			warnOverlap: true
		}
		expect(
			criteriaFieldsSchema.safeParse({ ...base, maxRentShare: 0.15 }).success
		).toBe(true)
		expect(
			criteriaFieldsSchema.safeParse({ ...base, maxRentShare: 15 }).success
		).toBe(false)
	})

	it('sacar el vínculo con Ayres es mandar null', () => {
		expect(linkAyresRequestSchema.parse({ branchId: null }).branchId).toBeNull()
	})
})
