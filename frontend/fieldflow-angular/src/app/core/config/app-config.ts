/** App-wide constants. FROZEN. Change values here, never hard-code them in features. */
export const API_BASE_URL = '/api';   // dev: proxied to http://localhost:5080 (proxy.conf.json)

export const STORAGE_KEYS = {
  session: 'fieldflow.session',
} as const;

export const INTERVALS = {
  /** Office live map refresh. */
  mapPollMs: 15_000,
  /** Field phone: send a location ping this often while on duty. */
  locationPingMs: 30_000,
  /** Dashboard auto-refresh. */
  dashboardPollMs: 60_000,
} as const;

export const LIMITS = {
  maxPhotos: 5,
  /** Photos are shrunk on the phone to this longest edge before upload. */
  photoMaxEdgePx: 1600,
  photoJpegQuality: 0.8,
} as const;

/** Default map centre (Karachi) when nothing else is known. */
export const DEFAULT_MAP_CENTER = { lat: 24.8607, lng: 67.0011, zoom: 11 } as const;
