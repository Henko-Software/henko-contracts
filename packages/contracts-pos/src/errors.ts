/** Claves de error propias de pos (además de las `common.*`). */
export const POS_ERRORS = [
	/** La caja no está enrolada o el secreto no coincide. */
	'pos.device_unknown',
	/** La caja fue dada de baja: al reconectar, borra lo que tiene. */
	'pos.device_revoked',
	/** La persona no opera en el local de esa caja. */
	'pos.out_of_scope',
	/** No existe ese turno (o es de otra caja). */
	'pos.shift_not_found',
	/** Ya hay otro turno abierto en la caja. */
	'pos.shift_already_open',
	/** El turno ya está cerrado. */
	'pos.shift_closed',
	/** La venta no cumple las reglas (renglones, totales, pago). */
	'pos.invalid_sale',
	/** Faltan datos fiscales o no corresponden al CAEA de la fecha. */
	'pos.invalid_voucher',
	/** No se encontró esa venta. */
	'pos.sale_not_found',
	/** Esa venta ya está anulada. */
	'pos.sale_voided',
	/** Se intentó anular sin conexión. */
	'pos.online_only',
	/** No se pudo armar la foto del local (el catálogo no contestó). */
	'pos.snapshot_unavailable',
	/** No hay punto de venta CAEA libre o fiscal no contestó. */
	'pos.point_of_sale_unavailable',
	/** El QR del ticket no tiene una firma válida para esa venta. */
	'pos.review_ticket_invalid'
] as const
export type PosErrorKey = (typeof POS_ERRORS)[number]
