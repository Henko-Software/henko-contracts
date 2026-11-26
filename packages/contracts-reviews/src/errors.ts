/** Claves de error propias de reviews (además de las `common.*`). */
export const REVIEWS_ERRORS = [
	/** H-NOTFOUND */
	'reviews.review_not_found',
	/** H-NOTFOUND */
	'reviews.point_not_found',
	/** El token del ticket no es válido (firma o venta). */
	'reviews.ticket_invalid',
	/** Ese ticket ya tiene su review. */
	'reviews.ticket_used',
	/** Pasaron los días para opinar con ese ticket. */
	'reviews.ticket_expired',
	/** La venta del ticket se anuló. */
	'reviews.ticket_voided',
	/** La venta todavía no llegó desde la caja: probar en un rato. */
	'reviews.ticket_pending',
	/** El QR del local está dado de baja. */
	'reviews.point_inactive',
	/** Ese local ya tiene su QR. */
	'reviews.point_exists',
	/** Demasiadas reviews desde ese dispositivo o red (QR del local). */
	'reviews.too_many_reviews',
	/** No se pudo validar el ticket (pos no contestó). */
	'reviews.ticket_unavailable'
] as const
export type ReviewsErrorKey = (typeof REVIEWS_ERRORS)[number]
