import { withTrailingSlash } from './pathHelpers'
import { socialProfilesOf } from './socialNetworks'
import { cvKeywords, cvDescription, cvTitle } from './cvSeo'

/*
 * Structured data (schema.org, JSON-LD) of every page, read by search engines and AI assistants. One @graph per page, its
 * nodes linked by their @id. The business and the person are the same on every page (one entity, one description); what
 * changes is the page, the services it offers and the towns they cover. Only what the visitor can read on the site.
 */
type Site = Record<string, string | undefined>
type Node = Record<string, unknown>
type Crumb = { name: string, path: string }
type Question = { q: string, a: string }
type Place = { name: string, department?: string }
type Service = { id: string, name: string, description: string, places?: Place[], items?: { name: string, text: string }[] }
// business = the description of the business, the same on every page
type Page = { url: string, title: string, description: string, locale: string, business: string, noIndex?: boolean }

// Designer, developer and owner of the site
export const AUTHOR = 'Djason CHERY'

// Fields of work shown on the home page (services and skills)
const KNOWS_ABOUT_FR = ['Développement web full-stack', 'Création de sites internet', 'Applications web', 'SEO (référencement naturel)',
    'AEO (Answer Engine Optimization)', 'GEO (Generative Engine Optimization)', 'AISO (AI Search Optimization)', 'Montage vidéo',
    'Effets visuels et compositing', 'Post-production audiovisuelle', 'Assistance informatique']
const KNOWS_ABOUT_EN = ['Full-stack web development', 'Website creation', 'Web applications', 'SEO (Search Engine Optimization)',
    'AEO (Answer Engine Optimization)', 'GEO (Generative Engine Optimization)', 'AISO (AI Search Optimization)', 'Video editing',
    'Visual effects and compositing', 'Audiovisual post-production', 'IT support']
const knowsAbout = (locale: string) => locale === 'en' ? KNOWS_ABOUT_EN : KNOWS_ABOUT_FR

const FRANCE = { '@type': 'Country', name: 'France' }
const homeOf = (site: Site) => withTrailingSlash(site.url ?? '')
const addressOf = (site: Site, path: string) => withTrailingSlash(`${site.url}${path}`)
const idOf = (site: Site, name: string) => `${site.url}/#${name}`
const refTo = (site: Site, name: string) => ({ '@id': idOf(site, name) })

// "16 rue Jean Jaurès 60150 Thourotte" -> its postal code and town (the street stays in the legal notice and the documents)
export const localityOf = (address: string) => {
    const match = String(address || '').match(/\b(\d{5})\s+([^,\n]+)/)
    return match ? { postalCode: match[1], locality: (match[2] ?? '').trim() } : null
}

const placeOf = (place: Place) => ({
    '@type': 'City',
    name: place.name,
    ...(place.department ? { containedInPlace: { '@type': 'AdministrativeArea', name: place.department } } : {}),
})

// The business (ProfessionalService, a kind of LocalBusiness): the town of the billing address, never the street
const businessSchema = (site: Site, page: Page): Node => {
    const locality = localityOf(site.invoiceAddress ?? '')
    const siret = String(site.siret ?? '').replace(/\s+/g, '')
    return {
        '@type': 'ProfessionalService',
        '@id': idOf(site, 'professional-service'),
        name: site.name,
        url: homeOf(site),
        image: `${site.url}/images/profile.jpg`,
        description: page.business,
        telephone: site.phone,
        email: site.email,
        priceRange: '€€',
        founder: refTo(site, 'person'),
        areaServed: FRANCE,
        address: {
            '@type': 'PostalAddress',
            ...(locality ? { postalCode: locality.postalCode, addressLocality: locality.locality } : {}),
            ...(site.area?.includes(',') ? { addressRegion: (site.area.split(',')[0] ?? '').trim() } : {}),
            addressCountry: 'FR',
        },
        // Profiles of admin > My info, in their order (not the WhatsApp chat link)
        sameAs: socialProfilesOf(site.socialLinks ?? ''),
        knowsAbout: knowsAbout(page.locale),
        contactPoint: {
            '@type': 'ContactPoint', telephone: site.phone, email: site.email, contactType: 'customer service', availableLanguage: ['fr', 'en'],
        },
        // Official number of the business, already in the legal notice (ISO 6523, 0009 = SIRET)
        ...(/^\d{14}$/.test(siret) ? { iso6523Code: `0009:${siret}` } : {}),
        ...(site.tva ? { taxID: site.tva, vatID: site.tva } : {}),
    }
}

// The person behind the business, with the portrait of the home page
const personSchema = (site: Site, page: Page): Node => ({
    '@type': 'Person',
    '@id': idOf(site, 'person'),
    name: AUTHOR,
    url: homeOf(site),
    image: site.aboutPhoto ? `${site.url}/api${site.aboutPhoto}` : `${site.url}/images/about-me.webp`,
    jobTitle: page.locale === 'en' ? 'Full-stack web developer' : 'Développeur web full-stack',
    worksFor: refTo(site, 'professional-service'),
    knowsAbout: knowsAbout(page.locale),
    sameAs: socialProfilesOf(site.socialLinks ?? ''),
    // The CV sent from the admin, a PDF in French at /cv
    ...(site.cvFile ? {
        subjectOf: {
            '@type': 'DigitalDocument', '@id': idOf(site, 'cv'), name: cvTitle(AUTHOR), description: cvDescription(AUTHOR), url: addressOf(site, '/cv'),
            encodingFormat: 'application/pdf', inLanguage: 'fr', keywords: cvKeywords(site.area).join(', '), author: refTo(site, 'person'), publisher: refTo(site, 'person'),
        },
    } : {}),
})

const authorshipOf = (site: Site) => {
    const author = refTo(site, 'person')
    return { creator: author, author, publisher: author, copyrightHolder: author }
}

/** A service of the business; "items" = what it includes, as written on the page. */
export const serviceSchema = (site: Site, service: Service): Node => ({
    '@type': 'Service',
    '@id': `${site.url}${service.id}`,
    name: service.name,
    description: service.description,
    provider: refTo(site, 'professional-service'),
    areaServed: service.places?.length ? service.places.map(placeOf) : FRANCE,
    ...(service.items?.length ? {
        hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: service.name,
            itemListElement: service.items.map(item => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: item.name, description: item.text } })),
        },
    } : {}),
})

/** The trail of the page, as shown at its top. */
export const breadcrumbSchema = (site: Site, crumbs: Crumb[]): Node => ({
    '@type': 'BreadcrumbList',
    '@id': `${addressOf(site, crumbs.at(-1)?.path ?? '')}#breadcrumb`,
    itemListElement: crumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, name: crumb.name, item: addressOf(site, crumb.path) })),
})

/** The questions shown on the page (path = its address), answers included. */
export const faqSchema = (site: Site, path: string, entries: Question[]): Node => ({
    '@type': 'FAQPage',
    '@id': `${addressOf(site, path)}#faq`,
    mainEntity: entries.map(entry => ({ '@type': 'Question', name: entry.q, acceptedAnswer: { '@type': 'Answer', text: entry.a } })),
})

/** JSON-LD of a page: the site, the page, the business, the person, then its own nodes (services, breadcrumb, questions). */
export const pageGraph = (site: Site, page: Page, extra: Node[] = []): Node => {
    const entity = [businessSchema(site, page), personSchema(site, page)]
    if (page.noIndex) return { '@context': 'https://schema.org', '@graph': entity }
    const refOf = (type: string) => {
        const id = extra.find(node => node['@type'] === type)?.['@id']
        return id ? { '@id': id } : undefined
    }
    return {
        '@context': 'https://schema.org',
        '@graph': [
            { '@type': 'WebSite', '@id': idOf(site, 'website'), name: site.name, url: homeOf(site), inLanguage: page.locale, ...authorshipOf(site) },
            {
                '@type': 'WebPage',
                '@id': `${page.url}#webpage`,
                name: page.title,
                url: page.url,
                description: page.description,
                inLanguage: page.locale,
                isPartOf: refTo(site, 'website'),
                about: refTo(site, 'professional-service'),
                breadcrumb: refOf('BreadcrumbList'),
                hasPart: refOf('FAQPage'),
                ...authorshipOf(site),
            },
            ...entity,
            ...extra,
        ],
    }
}

/** <script> of the JSON-LD, one per page: its key replaces it when the language or the page changes; "<" escaped. */
export const schemaScript = (graph: Node) =>
    ({ key: 'schema-graph', type: 'application/ld+json' as const, innerHTML: JSON.stringify(graph).replace(/</g, '\\u003c') })
