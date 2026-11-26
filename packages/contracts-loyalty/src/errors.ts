/** Claves de error propias de loyalty (además de las `common.*`). */
export const LOYALTY_ERRORS = [
	'loyalty.member_not_found',
	/** Ese teléfono ya es socio (`details.memberId`). */
	'loyalty.phone_taken',
	/** El socio está archivado: no suma ni canjea. */
	'loyalty.member_archived',
	'loyalty.reward_not_found',
	/** El premio no vale hoy o en ese local. */
	'loyalty.reward_unavailable',
	/** No le alcanzan los puntos. */
	'loyalty.insufficient_points',
	/** Ya canjeó lo que puede hoy. */
	'loyalty.daily_limit',
	'loyalty.redemption_not_found',
	/** El canje ya se usó en una venta o se canceló. */
	'loyalty.redemption_closed',
	'loyalty.team_member_not_found',
	/** El usuario no está vinculado a un empleado. */
	'loyalty.not_an_employee',
	'loyalty.request_not_found',
	/** El pedido ya se decidió. */
	'loyalty.request_closed',
	/** El link ya se usó o venció. */
	'loyalty.link_expired',
	/** Fuera de los locales de la persona. */
	'loyalty.out_of_scope'
] as const
export type LoyaltyErrorKey = (typeof LOYALTY_ERRORS)[number]
