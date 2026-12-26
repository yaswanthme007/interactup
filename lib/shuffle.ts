import { flushSync } from 'react-dom'
/** Lets items travel to their new places instead of blinking. */
export function shuffle(update: () => void) {
  const d = document as Document & { startViewTransition?: (f: () => void) => unknown }
  if (!d.startViewTransition || document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches) return update()
  d.startViewTransition(() => flushSync(update))
}
