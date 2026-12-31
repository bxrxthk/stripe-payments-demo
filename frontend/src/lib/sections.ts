import { prefersLessMotion } from './motion'

/** The shop's sections that links can jump to. */
export const SECTIONS = ['collection', 'how'] as const
export type Section = (typeof SECTIONS)[number]

export const isSection = (id: string): id is Section => (SECTIONS as readonly string[]).includes(id)

/**
 * Scroll to a shop section so its top sits just under the sticky header. Smooth unless the
 * device or Lumora's Settings ask for less motion. Returns false when the section isn't on
 * this page.
 */
export function scrollToSection(id: Section) {
  const el = document.getElementById(id)
  if (!el) return false
  const header = document.querySelector('.r5-header')
  const offset = (header?.getBoundingClientRect().height ?? 0) + 12
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset)
  window.scrollTo({ top, behavior: prefersLessMotion() ? 'auto' : 'smooth' })
  return true
}
