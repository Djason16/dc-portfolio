import { useHead, useSeoMeta } from '#imports'
import { withTrailingSlash } from './pathHelpers'
import { AUTHOR, pageGraph, schemaScript } from './schema'

/*
 * <head> of the local pages (city pages and the zone page): title, description, keywords, canonical, Open Graph, and the
 * JSON-LD of utils/schema.ts (the business and the person of the other pages, then the service of this page with the towns
 * it covers, the breadcrumb and the questions). "business" = the description of the business, the same on every page.
 */
type Site = Record<string, string>
type LocalPage = { title: string, description: string, keywords: string, business: string, path: string, image?: string, noIndex?: boolean }

/** Meta tags, canonical and JSON-LD of a local page (French: the language of these pages). */
export const applyLocalSeo = (site: Site, page: LocalPage, schemas: Record<string, unknown>[]) => {
    const url = withTrailingSlash(`${site.url}${page.path}`)
    const image = `${site.url}${page.image ?? '/images/profile.jpg'}`
    useSeoMeta({
        title: page.title,
        description: page.description,
        author: AUTHOR,
        generator: 'DC Scaffold',
        robots: page.noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        ogTitle: page.title,
        ogDescription: page.description,
        ogType: 'website',
        ogUrl: url,
        ogImage: image,
        ogImageAlt: page.title,
        ogSiteName: site.name,
        ogLocale: 'fr_FR',
        twitterCard: 'summary_large_image',
        twitterTitle: page.title,
        twitterDescription: page.description,
        twitterImage: image,
    })
    useHead({
        meta: [{ name: 'keywords', content: page.keywords }],
        link: [{ rel: 'canonical', href: url }],
        script: [schemaScript(pageGraph(site, {
            url, title: page.title, description: page.description, locale: 'fr', business: page.business, noIndex: page.noIndex,
        }, schemas))],
    })
}

// A description of 160 characters at most, cut at a word
export const shortDescription = (text: string, max = 158) => text.length <= max ? text : `${text.slice(0, text.lastIndexOf(' ', max - 1))}…`
