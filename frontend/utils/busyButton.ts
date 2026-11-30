/*
 * The button the user clicked shows that something is running: while the requests it started run (utils/api.ts wraps every
 * request in trackBusy), it gets .is-loading and aria-busy (spinner in hero-button.css / icon-button.css).
 *   await trackBusy(() => fetch(...))
 * A request counts as started by a click when it begins less than 1.5 s after that click or after the end of a request of
 * the same button (chained requests); the polling of the admin (every 20 s) never shows it. After a confirm window (its own
 * button is gone), the button clicked before it is the one shown.
 */
const STARTED_MS = 1500
const KEPT_MS = 60000
let clicks: { el: HTMLElement, at: number }[] = []
const pending = new Map<HTMLElement, number>()

if (import.meta.client) {
    document.addEventListener('click', (event) => {
        const el = (event.target as Element | null)?.closest?.('button, a.custom-button') as HTMLElement | null
        if (el) clicks = [{ el, at: Date.now() }, ...clicks.filter(c => c.el !== el && Date.now() - c.at < KEPT_MS)].slice(0, 4)
    }, true)
}

const target = () => {
    if (!import.meta.client || !clicks.length || Date.now() - clicks[0]!.at > STARTED_MS) return null
    return clicks.find(c => c.el.isConnected && Date.now() - c.at < KEPT_MS)?.el || null
}
const mark = (el: HTMLElement, busy: boolean) => {
    el.classList.toggle('is-loading', busy)
    if (busy) el.setAttribute('aria-busy', 'true')
    else el.removeAttribute('aria-busy')
}

export const trackBusy = async <T>(request: () => Promise<T>): Promise<T> => {
    const el = target()
    if (el) { pending.set(el, (pending.get(el) || 0) + 1); mark(el, true) }
    try {
        return await request()
    } finally {
        if (el) {
            const left = (pending.get(el) || 1) - 1
            if (left > 0) pending.set(el, left)
            else { pending.delete(el); mark(el, false) }
            // A request chained right after this one still belongs to the same click
            const click = clicks.find(c => c.el === el)
            if (click) click.at = Date.now()
            else clicks.unshift({ el, at: Date.now() })
        }
    }
}
