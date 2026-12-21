/** True for the static preview build, which runs on sample data with no backend or Stripe calls. */
export const PREVIEW = import.meta.env.VITE_PREVIEW === 'true'
