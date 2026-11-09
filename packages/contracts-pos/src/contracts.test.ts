import { describe, expect, it } from 'vitest'

import { commandResultSchema, posCommandSchema } from './commands.js'

const operator = { id: 'u1', name: 'Ana', role: 'cashier' }

describe('comandos de la caja', () => {
	it('una venta con CAEA pasa; un id que no es UUID no', () => {
		const sale = {
			id: '01922222-1111-7000-8000-000000000001',
			deviceAt: '2026-11-09T12:00:00.000Z',
			operator,
			type: 'sale.record',
			saleId: '01922222-1111-7000-8000-000000000002',
			shiftId: '01922222-1111-7000-8000-000000000003',
			date: '2026-11-09',
			lines: [
				{
					articleId: 'ar-1',
					name: 'Muzzarella',
					quantity: 1,
					netCents: 100_000,
					grossCents: 121_000,
					vatRate: 'general'
				}
			],
			totalCents: 121_000,
			payment: { method: 'cash', tenderedCents: 150_000 },
			snapshotVersion: 'abcdef12',
			fiscal: {
				mode: 'caea',
				caea: '12345678901234',
				pointOfSale: 101,
				voucherType: 6,
				number: 1,
				reportDeadline: '2026-11-23'
			}
		}
		expect(posCommandSchema.safeParse(sale).success).toBe(true)
		expect(posCommandSchema.safeParse({ ...sale, id: 'x' }).success).toBe(false)
	})

	it('el resultado trae valores por defecto', () => {
		const result = commandResultSchema.parse({
			commandId: '01922222-1111-7000-8000-000000000001',
			status: 'accepted'
		})
		expect(result).toMatchObject({ duplicate: false, reviewReasons: [] })
	})
})
