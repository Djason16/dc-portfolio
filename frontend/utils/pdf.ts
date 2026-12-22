import { createApp, nextTick, type Component } from 'vue'
import { trackBusy } from './busyButton'

/*
 * PDF of a quote, invoice or contract, downloaded at once (no print window): real text (it can be selected and searched),
 * the fonts of the site, the ink of the site on every page to the edges.
 *   1. the Vue template (components/views/Documents) is mounted in a hidden frame, with the styles of the site,
 *      laid out as one A4 column (the pages are cut by the drawing)
 *   2. that sheet is drawn into an A4 PDF (utils/pdfRender.js) and saved as <number>.pdf
 *
 *   await exportPdf({ component: BillingDocument, props: {...}, fileName: 'DE-2026-0001' })
 *   const base64 = await exportPdf({ ..., output: 'base64' })     the same file, not saved: sent by email (useDocumentMail)
 */

// The sheet as one A4 column: no ground of its own (the PDF draws the ink on each page), no room above and under it
// (each page of the PDF has its own), never shorter or longer than its content
const LAYOUT_CSS = `
    html, body { margin: 0; padding: 0; background: #111417; -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
    .billing-document, .contract-container {
        background: transparent !important;
        width: 210mm !important;
        min-height: 0 !important;
        margin: 0 !important;
        zoom: 1 !important;
        box-shadow: none !important;
    }
    .billing-document { padding-top: 0 !important; padding-bottom: 0 !important; }
    .contract-container .content { padding-top: 0 !important; padding-bottom: 0 !important; }
    .billing-document.is-tight .bd-head { padding: 16px 0 14px !important; }
    .billing-document.is-tight .bd-title { margin-bottom: 12px !important; }
    .billing-document.is-tight .bd-parties { padding: 10px 0 !important; }
    .contract-container .clause-gap { padding: 0 !important; background: none !important; color: inherit !important; }
    .billing-document.is-tight .bd-lines { margin-top: 16px !important; }
    .billing-document.is-tight .bd-lines td { padding-top: 6px !important; padding-bottom: 6px !important; }
    .billing-document.is-tight .bd-block { margin-top: 12px !important; padding-top: 10px !important; }
    .billing-document.is-tight .bd-foot { margin-top: 14px !important; }
`

// A quote or invoice a little longer than one page: less room between its blocks (the sizes of the texts are kept), only when
// that makes it fit, so its bottom bar never goes alone on a second page (a payment received added to a long invoice)
const tighten = (sheet: HTMLElement, room: number) => {
    if (!sheet.classList.contains('billing-document') || sheet.getBoundingClientRect().height <= room) return
    sheet.classList.add('is-tight')
    if (sheet.getBoundingClientRect().height > room) sheet.classList.remove('is-tight')
}

// Every image of the frame loaded (the logo), or failed
// (5 s at most for one: a lost image must not leave the button turning forever)
const imagesLoaded = (doc: Document) => Promise.all([...doc.images].map(img => img.complete ? null : new Promise(done => { img.onload = img.onerror = done; setTimeout(done, 5000) })))

// Every font of the site loaded in the frame before anything is measured: a browser loads a font only when it first draws it,
// and a word measured in a fallback font, then drawn in the font of the site, would be out of place
const fontsLoaded = async (doc: Document) => {
    await Promise.allSettled([...doc.fonts].map(face => face.load()))
    await doc.fonts.ready
    // The page laid out again with the fonts loaded: asked for by reading a size. Never requestAnimationFrame here: Safari
    // draws almost no frame of a page out of sight, the PDF took 20 seconds
    await new Promise(done => setTimeout(done, 50))
    void doc.body.offsetHeight
}

// The button clicked shows it is loading while the PDF is drawn (utils/busyButton.ts)
export const exportPdf = (options: { component: Component, props: Record<string, unknown>, fileName: string, output?: 'save' | 'base64' }) => trackBusy(() => drawPdf(options))

const drawPdf = async ({ component, props, fileName, output = 'save' }: { component: Component, props: Record<string, unknown>, fileName: string, output?: 'save' | 'base64' }) => {
    if (import.meta.server) return

    // An A4 frame out of sight, with the styles of the site and the layout above
    const frame = document.createElement('iframe')
    frame.setAttribute('aria-hidden', 'true')
    frame.style.cssText = 'position: fixed; left: -300mm; top: 0; width: 210mm; height: 297mm; border: 0; visibility: hidden; pointer-events: none;'
    document.body.appendChild(frame)
    const doc = frame.contentDocument!
    doc.open()
    doc.write('<!doctype html><html lang="fr"><head><meta charset="utf-8"></head><body></body></html>')
    doc.close()
    // The styles of the site: a stylesheet given as a link loads later, it is waited for before anything is measured.
    // A disabled one (Nuxt keeps the stylesheet of a page disabled when its styles are already in the page) never loads:
    // skipped; and never more than 5 s for one (a lost request must not leave the button turning forever)
    const sheets: Promise<unknown>[] = []
    for (const node of document.querySelectorAll('style, link[rel="stylesheet"]')) {
        if (node instanceof HTMLLinkElement && node.disabled) continue
        const copy = node.cloneNode(true)
        if (copy instanceof HTMLLinkElement) sheets.push(new Promise(done => { copy.onload = copy.onerror = done; setTimeout(done, 5000) }))
        doc.head.appendChild(copy)
    }
    const style = doc.createElement('style')
    style.textContent = LAYOUT_CSS
    doc.head.appendChild(style)

    const place = doc.createElement('div')
    doc.body.appendChild(place)
    const app = createApp(component, props)
    app.mount(place)
    try {
        await Promise.all(sheets)
        await nextTick()
        await fontsLoaded(doc)
        await imagesLoaded(doc)
        const { PAGE_ROOM, renderPdf } = await import('./pdfRender')
        const sheet = doc.querySelector<HTMLElement>('.billing-document, .contract-container')!
        tighten(sheet, PAGE_ROOM)
        const pdf = await renderPdf(sheet)
        if (output === 'base64') return pdf.output('datauristring').split(',')[1]
        pdf.save(`${fileName}.pdf`)
    } finally {
        app.unmount()
        frame.remove()
    }
}
