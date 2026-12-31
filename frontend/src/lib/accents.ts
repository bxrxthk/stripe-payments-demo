/** The colour each product's artwork is drawn in, shared by every page that shows a product. */
export const ACCENTS: Record<string, string> = {
  'desk-lamp': 'amber',
  'notebook-set': 'sage',
  'wireless-charger': 'slate',
  'ceramic-mug': 'clay',
  'desk-mat': 'ocean',
  'plant-pot': 'moss',
}

export const accentFor = (productId: string) => ACCENTS[productId] ?? 'slate'
