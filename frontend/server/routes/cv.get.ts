import { cvDescription, cvKeywords, cvTitle } from '@/utils/cvSeo'

// The CV of the site owner, always the last one sent from the admin (My info): https://<site>/cv, the one address to share
// (LinkedIn, Linktree...). Shown in the browser, saved as "CV_<Name>.pdf"; no CV yet: back to the home page.
// Link previews (LinkedIn, Facebook, WhatsApp...) cannot read a PDF: their bots get a short card (title, text, photo)
// instead, people always get the PDF itself.
const PREVIEW_BOTS = /linkedinbot|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|slackbot|discordbot|skypeuripreview|pinterest|redditbot|embedly|google-pagerenderer/i

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)

const previewCard = (name: string, siteUrl: string, area: string) => {
    const title = escapeHtml(cvTitle(name))
    const description = escapeHtml(cvDescription(name))
    const image = `${siteUrl}/images/cv.jpg`
    return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${title}</title>`
        + `<meta name="description" content="${description}"><meta name="robots" content="noindex">`
        + `<meta name="keywords" content="${escapeHtml(cvKeywords(area).join(', '))}"><meta name="author" content="${escapeHtml(name)}"><meta name="publisher" content="${escapeHtml(name)}">`
        + `<link rel="canonical" href="${siteUrl}/cv/"><meta property="og:type" content="profile"><meta property="og:url" content="${siteUrl}/cv/">`
        + `<meta property="og:title" content="${title}"><meta property="og:description" content="${description}">`
        + `<meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${title}">`
        + `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">`
        + `<meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${image}">`
        + `</head><body><a href="${siteUrl}/cv" title="${title}">${title}</a></body></html>`
}

export default defineEventHandler(async (event) => {
    const settings = await SettingsHelper.all()
    const file = await UploadHelper.readCv(settings.cvFile ?? '')
    if (!file) return sendRedirect(event, '/', 302)

    const name = settings.name || 'Djason CHERY'
    const siteUrl = (useLiveConfig().public.frontendDomain || getRequestURL(event).origin).replace(/\/$/, '')
    if (PREVIEW_BOTS.test(getHeader(event, 'user-agent') ?? '')) {
        setResponseHeaders(event, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300', 'Vary': 'User-Agent' })
        return previewCard(name, siteUrl, settings.area ?? '')
    }

    const fileName = `CV_${(settings.name || 'CV').normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_')}.pdf`
    setResponseHeaders(event, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${fileName}"`,
        // A new CV shows within 5 minutes
        'Cache-Control': 'public, max-age=300',
        'X-Content-Type-Options': 'nosniff',
        'Link': `<${siteUrl}/cv/>; rel="canonical"`,
        'Vary': 'User-Agent',
    })
    return CvHelper.describe(settings.cvFile ?? '', file, name, settings.area ?? '')
})
