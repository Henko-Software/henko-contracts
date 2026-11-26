/**
 * Errores de la autenticación completa (recuperar contraseña, invitaciones,
 * dos pasos, llaves de acceso, Google, sesiones y bloqueo). Van aparte para
 * que `identity.ts` no crezca; se suman a `IDENTITY_ERRORS`.
 */
export const AUTH_ERRORS = [
	/** Link de un solo uso vencido, usado o anulado (reset o invitación). */
	'identity.token_invalid',
	/** El código de dos pasos o de recuperación no es correcto. */
	'identity.second_factor_invalid',
	/** El paso pendiente (dos pasos, llave de acceso) venció o ya se usó. */
	'identity.challenge_expired',
	/** Bloqueo temporal por intentos fallidos (mismo error exista o no el mail). */
	'identity.too_many_attempts',
	/** La llave de acceso no se pudo verificar. */
	'identity.passkey_invalid',
	/** Esa cuenta de Google no tiene un usuario (ni invitación) o su dominio no está permitido. */
	'identity.google_not_allowed',
	/** Esa cuenta de Google ya está vinculada a otra persona. */
	'identity.google_taken',
	'identity.user_not_found',
	'identity.passkey_not_found',
	'identity.session_not_found',
	/** No se puede sacar la única forma de entrar que queda. */
	'identity.last_sign_in_method',
	/** El rol pide dos pasos: no se puede quedar sin ninguno. */
	'identity.second_factor_required',
	/** Activar el código sin haber pedido el QR antes. */
	'identity.totp_not_pending',
	/** La contraseña actual (para cambiarla o desactivar dos pasos) no es correcta. */
	'identity.wrong_password',
	/** El rol pide dos pasos y la persona todavía no los activó. */
	'identity.second_factor_setup_required',
	/** La invitación sólo se puede reenviar o anular a quien no activó. */
	'identity.user_not_invited'
] as const
