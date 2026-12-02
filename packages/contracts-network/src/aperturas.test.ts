import { describe, expect, it } from 'vitest'

import {
	analysisEventSchema,
	competitionConfigSchema,
	evaluationSchema,
	storeFieldsSchema
} from './index.js'

describe('contrato de network: aperturas 0.3', () => {
	it('una regex que no compila no entra en la configuración', () => {
		const base = {
			osm: [{ key: 'amenity', values: ['restaurant'] }],
			words: ['pizza'],
			brands: [],
			label: 'Competidor',
			description: ''
		}
		expect(
			competitionConfigSchema.safeParse({ ...base, ownPattern: 'big\\s*pizza' })
				.success
		).toBe(true)
		expect(
			competitionConfigSchema.safeParse({ ...base, ownPattern: '(sin cerrar' })
				.success
		).toBe(false)
	})

	it('un local viejo (0.1) se lee con los campos nuevos en su valor por defecto', () => {
		const store = storeFieldsSchema.parse({
			customerId: 'c-1',
			name: 'Local',
			address: 'Calle 1',
			point: { lat: -34.6, lon: -58.4 },
			openedOn: '2020-01-01',
			publicMonthly: null
		})
		expect(store.operatingStatus).toBe('open')
		expect(store.rentCurrency).toBe('ARS')
		expect(store.notes).toBe('')
	})

	it('los avisos del análisis se distinguen por `type`', () => {
		expect(
			analysisEventSchema.parse({ type: 'step', step: 'population' })
		).toEqual({ type: 'step', step: 'population' })
		expect(
			analysisEventSchema.parse({
				type: 'layer',
				layer: 'transit',
				status: 'searching'
			})
		).toEqual({
			type: 'layer',
			layer: 'transit',
			status: 'searching',
			pois: []
		})
		expect(
			analysisEventSchema.safeParse({ type: 'step', step: 'otro' }).success
		).toBe(false)
	})

	it('una ficha guardada antes de 0.2 sigue leyéndose', () => {
		expect(evaluationSchema.shape.around.parse(undefined)).toEqual([])
		expect(evaluationSchema.shape.census.parse(undefined)).toBeNull()
	})
})
