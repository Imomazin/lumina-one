import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE = 'Lumina ONE'

/** Names the document after the page's visible main heading, so each route has its own title (WCAG 2.4.2). */
export function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const fallback = document.title
    if (pathname === '/') return
    let frame = 0
    const update = () => {
      frame = 0
      const heading = [...document.querySelectorAll('h1')].find(h => h.getBoundingClientRect().height > 0)
      const clean = (e?: Element | null) => e?.textContent?.replace(/\s+/g, ' ').trim() || ''
      const text = clean(heading)
      // Studio tabs are router links inside the page; name the current one so each tab has its own title.
      const tab = clean(document.querySelector('main [aria-current="page"]'))
      const name = tab && text && !text.toLowerCase().includes(tab.toLowerCase()) ? `${tab} · ${text}` : text
      const next = name ? (name.includes(SITE) ? name : `${name} · ${SITE}`) : fallback
      if (document.title !== next) document.title = next
    }
    update()
    const observer = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(update) })
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame); document.title = fallback }
  }, [pathname])
  return null
}
