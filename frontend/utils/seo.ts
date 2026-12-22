import { useHead } from "#imports";
import { withTrailingSlash } from './pathHelpers';
import { AUTHOR, faqSchema, pageGraph, schemaScript, serviceSchema } from './schema';
import { homeFaq } from '@/data/faq';
import { services } from '@/data/services';

// SEO of every page: seoConfig below, seoMetaData() builds the <head> of one page (composables/useSeo.js)

const YEAR = new Date().getFullYear()

// <head> of each page: address, image, indexing (titles and descriptions in plugins/translations/common/seo.js)
const seoConfig: Record<string, { url: string, image?: string, keywords?: string, keywordsEn?: string, noIndex?: boolean, [key: string]: unknown }> = {
    notFound: {
        url: "",
        image: "/images/error.jpg",
        noIndex: true
    },
    serverError: {
        url: "",
        image: "/images/error.jpg",
        noIndex: true
    },
    index: {
        url: "",
        image: "/images/profile.jpg",
        keywords: `Djason Chery, développeur web full-stack, développeur web freelance, création site web sur mesure, développement web, SEO, AEO, GEO, AISO, post-production audiovisuelle, effets visuels, compositing, montage vidéo, services informatiques, réparation informatique, full-stack web developer, custom website development, video editing, visual effects, IT support, ${YEAR}`
    },
    privacy: {
        url: "/privacy",
        image: "/images/privacy.jpg",
        keywords: `politique de confidentialité, protection des données, RGPD, confidentialité site web, privacy policy, personal data protection, GDPR, website privacy, ${YEAR}`
    },
    terms: {
        url: "/terms",
        image: "/images/terms.jpg",
        keywords: `conditions générales de vente, conditions d’utilisation, prestations web, prestations audiovisuelles, terms and conditions, web services terms, audiovisual services terms, ${YEAR}`
    },
    legal: {
        url: "/legal",
        image: "/images/legal.jpg",
        keywords: `mentions légales, informations légales, éditeur du site, hébergeur, propriété intellectuelle, legal notice, website legal information, hosting provider, intellectual property, ${YEAR}`
    },
    refundPolicy: {
        url: "/refund-policy",
        image: "/images/refund.jpg",
        keywords: `politique de remboursement, remboursement prestations web, remboursement prestations audiovisuelles, refund policy, web services refund, audiovisual services refund, ${YEAR}`
    },
    withdrawal: {
        url: "/withdrawal",
        image: "/images/refund.jpg",
        keywords: `rétractation en ligne, droit de rétractation, formulaire de rétractation, online withdrawal, right of withdrawal, withdrawal form, ${YEAR}`
    },
    book: {
        url: "/book",
        image: "/images/profile.jpg",
        keywords: `réserver un créneau, prise de rendez-vous en ligne, appel téléphonique, appel visio, rendez-vous développeur web, book a call, online booking, video call, meeting, ${YEAR}`
    },
    // Video room of a booking (its address is a secret) and the personal room /room/: no url of their own here, never indexed
    room: {
        url: "",
        image: "/images/profile.jpg",
        noIndex: true
    },
    payMe: {
        url: "/pay-me",
        image: "/images/pay.jpg",
        keywords: `paiement sécurisé, Stripe, règlement prestation, paiement en ligne, secure payment, online payment, Stripe payment, ${YEAR}`
    },
    login: {
        url: "/login",
        image: "/images/login.jpg",
        keywords: `connexion administration, espace administrateur, authentification sécurisée, admin login, secure authentication, dashboard access, ${YEAR}`,
        noIndex: true
    },
    // Page of the link of a forgotten password (its address holds a secret): never indexed
    resetPassword: {
        url: "/reset-password",
        image: "/images/login.jpg",
        noIndex: true
    },
    // Pages of the DC tools licences (opened from the tools, the e-mails and Stripe): never indexed
    licenseManage: {
        url: "/licenses/manage",
        image: "/images/pay.jpg",
        noIndex: true
    },
    licenseThanks: {
        url: "/licenses/thanks",
        image: "/images/pay.jpg",
        noIndex: true
    },
    admin: {
        url: "/admin",
        image: "/images/admin.jpg",
        keywords: `administration site, tableau de bord, gestion de contenu, site administration, admin dashboard, content management, ${YEAR}`,
        noIndex: true
    }
}

// Generates SEO metadata for a page ("site" = useSite(), like the buildSeo of DC Scaffold (https://tools.djason-chery.dev/en/scaffold/))
export const seoMetaData = (pageKey: string, lang: { current: { value: string }, getTranslation: (key: string, values?: Record<string, string | number>) => string }, site: Record<string, string>) => {
    const { name, url: baseUrl } = site

    const {
        url = "",
        image = "/images/profile.jpg",
        keywords = lang.current.value === "en"
            ? `Djason Chery, full-stack web developer, freelance developer, custom website development, SEO, AEO, GEO, AISO, audiovisual post-production, visual effects, compositing, video editing, IT support, ${YEAR}`
            : `Djason Chery, développeur web full-stack, développeur freelance, création site web sur mesure, SEO, AEO, GEO, AISO, post-production audiovisuelle, effets visuels, compositing, montage vidéo, assistance informatique, ${YEAR}`,
        noIndex = false
    } = seoConfig[pageKey] || {}

    // Title and description of the page in the current language
    const locale = lang.current.value
    const keyCap = pageKey.charAt(0).toUpperCase() + pageKey.slice(1)
    const title = lang.getTranslation(
        pageKey === "index" ? "seoIndexTitle" : `seo${keyCap}Title`,
        { name: name ?? "" }
    )
    const description = lang.getTranslation(
        pageKey === "index" ? "seoIndexDescription" : `seo${keyCap}Description`,
        { name: name ?? "" }
    )

    // One address per page: English is a switch on the same page, not another address (no /en/ pages)
    const pageUrl = withTrailingSlash(`${baseUrl}${url}`)

    // Pages hidden from search engines: errors, login, admin
    const robotsContent = noIndex
        ? "noindex, nofollow"
        : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"

    const socialImage = `${baseUrl}${image}`

    // Structured data (utils/schema.ts): the site, the page, the business and the person; on the home page, the services
    // and the questions as they are shown there (the number or the emoji before a text left out)
    const t = lang.getTranslation
    const plain = (key: string) => t(key).replace(/^[^\p{L}]+/u, "")
    const homeNodes = pageKey !== "index" ? [] : [
        ...services.map(service => serviceSchema(site, {
            id: `/#service-${service.titleKey}`,
            name: t(service.titleKey),
            description: plain(service.introKey),
            items: service.sections.map(step => ({ name: plain(step.titleKey), text: t(step.contentKey ?? "") })),
        })),
        faqSchema(site, "", homeFaq(t, site, lang.current.value)),
    ]
    const graph = pageGraph(site, {
        url: pageUrl, title, description, locale, noIndex,
        business: t("seoIndexDescription", { name: name ?? "" }),
    }, homeNodes)

    // Meta tags: description, Open Graph and Twitter cards
    const meta = {
        title,
        description,
        author: AUTHOR,
        publisher: AUTHOR,
        // Project generator the site is built with (legal notice, section 9)
        generator: "DC Scaffold",
        keywords,
        robots: robotsContent,
        "og:title": title,
        "og:description": description,
        "og:type": "website",
        "og:url": pageUrl,
        "og:image": socialImage,
        "og:image:width": "1200",
        "og:image:height": "630",
        "og:image:alt": title,
        "og:site_name": name,
        "og:locale": locale === "en" ? "en_US" : "fr_FR",
        "og:locale:alternate": locale === "en" ? "fr_FR" : "en_US",
        "twitter:card": "summary_large_image",
        "twitter:title": title,
        "twitter:description": description,
        "twitter:image": socialImage,
        "twitter:image:alt": title
    }

    // Canonical address and structured data in the <head>
    useHead({
        link: [
            { rel: "canonical", href: pageUrl }
        ],
        script: [schemaScript(graph)]
    })

    // Returns meta only — useSeoMeta is called from the page
    return meta
}