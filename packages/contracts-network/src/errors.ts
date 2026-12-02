/** Claves de error propias de network (además de las `common.*`). */
export const NETWORK_ERRORS = [
	'network.site_not_found',
	/** Esa dirección ya está guardada como lugar. */
	'network.site_exists',
	/** Un lugar descartado sólo se mueve para volver a abrirlo («Para mirar»). */
	'network.site_discarded',
	'network.store_not_found',
	/** Ese cliente ya tiene un local en la red. */
	'network.store_exists',
	/** La dirección no la buscó nadie: no sabemos dónde queda. */
	'network.address_not_found',
	/** El geocodificador o el mapa no respondieron. */
	'network.provider_unavailable',
	'network.criteria_not_found',
	'network.listing_not_found',
	/** El aviso ya se guardó como lugar. */
	'network.listing_has_site',
	'network.alert_not_found',
	/** La IA no está configurada o el modelo no respondió. */
	'network.assistant_unavailable',
	/** No se entendió el audio. */
	'network.transcription_empty',
	/** Esa sucursal de Ayres ya es de otro local. */
	'network.ayres_branch_taken',
	'network.ayres_branch_not_found',
	/** Ayres no respondió. */
	'network.ayres_unavailable',
	/** El archivo a importar no se pudo leer (sin columnas, sin puntos, muy grande). */
	'network.import_unreadable',
	'network.transfer_not_found',
	/** Ese traspaso ya se cerró, o el local ya tiene uno en curso. */
	'network.transfer_conflict',
	/** Ese lugar ya se convirtió en local. */
	'network.site_converted'
] as const
export type NetworkErrorKey = (typeof NETWORK_ERRORS)[number]
