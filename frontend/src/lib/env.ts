/** True for the static preview build, which runs on sample data with no backend or Stripe calls. */
export const PREVIEW = import.meta.env.VITE_PREVIEW === 'true'

/**
 * True in the claude.ai preview, which runs in a frame and keeps the route in memory. The hosted
 * demo is a preview build too, but with real addresses (VITE_ROUTER=browser).
 */
export const IN_MEMORY_ROUTES = PREVIEW && import.meta.env.VITE_ROUTER !== 'browser'
