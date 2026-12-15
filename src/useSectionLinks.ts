import { useEffect } from 'react'

/** Space left between the sticky header and a section's heading after a menu link is used. Matches styles.css. */
const GAP = 24

function sectionFor(hash: string | null | undefined) {
  const id = hash?.startsWith('#') ? hash.slice(1) : ''
  const el = id ? document.getElementById(id) : null
  return el?.classList.contains('section') ? el : null
}

function scrollToSection(section: HTMLElement, smooth: boolean) {
  const header = document.querySelector('.nav')?.getBoundingClientRect().height ?? 0
  const pad = parseFloat(getComputedStyle(section).paddingTop) || 0
  const top = section.getBoundingClientRect().top + window.scrollY + pad - header - GAP
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduce ? 'smooth' : 'auto' })
}

/**
 * In-page links to a section land with its heading just under the sticky header,
 * instead of at the top of the section's padding. The same offset is set in CSS
 * (scroll-margin-top on .section); this makes the behaviour identical in every
 * browser when a link is tapped, and when the page is opened with a #section address.
 */
export function useSectionLinks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const hash = (e.target as Element | null)?.closest?.('a[href^="#"]')?.getAttribute('href')
      const section = sectionFor(hash)
      if (!section) return

      e.preventDefault()
      scrollToSection(section, true)
      try {
        history.pushState(null, '', hash)
      } catch {
        /* embedded previews may not allow it */
      }
      section.setAttribute('tabindex', '-1')
      section.focus({ preventScroll: true })
    }
    document.addEventListener('click', onClick)

    // Opened with a #section address: the page is drawn after the browser looked for it, so go there now.
    // Fonts and images above the section can still move it, so settle again once they are in.
    const initial = sectionFor(window.location.hash)
    let live = true
    const settle = () => {
      if (live && initial) scrollToSection(initial, false)
    }
    if (initial) {
      requestAnimationFrame(settle)
      void document.fonts?.ready.then(settle)
      if (document.readyState !== 'complete') window.addEventListener('load', settle, { once: true })
    }

    return () => {
      live = false
      document.removeEventListener('click', onClick)
      window.removeEventListener('load', settle)
    }
  }, [])
}
