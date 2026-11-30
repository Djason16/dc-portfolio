import { DEFAULT_CLAUSE_LIBRARY } from './contractClauseLibrary'

/*
 * What a contract can change from the standard model (components/views/Documents/ContractContainer.vue), kept in its options:
 *   options.variants  ready-made options ticked on the draft: each one swaps the texts of every article it touches together,
 *                     so the articles never contradict each other (noMaintenance: Warranties and maintenance; noPortfolio:
 *                     the portfolio sentence of Intellectual property). The source code is never assigned by an option: the
 *                     client buys it on a separate quote (intellectualProperty_web)
 *   options.clauses   particular conditions [{ title, text }]: an article of their own before the signatures, which prevails
 *                     over the other articles and the terms; written by hand or taken from the library (admin > Contract clauses)
 * A finalized contract keeps them: its PDF never changes when the library changes.
 *
 *   variantsFor('web')                         ['noMaintenance', 'noPortfolio']
 *   activeVariants(doc.options)                the ticked options that apply to its service
 *   cleanClauses(body.options.clauses)         [{ title, text }] trimmed and capped (the server saves only that)
 *   clauseLibrary(settings.contractClauses, 'fr')   the saved library, or the starting one when never saved
 */

export type ContractClause = { title: string, text: string }
export type LibraryClause = ContractClause & { id: string }

// The articles of a contract in their order (ContractContainer); each one is numbered from its place, the particular
// conditions only when there are some (they come after every standard article, so those keep their number)
export const CONTRACT_ARTICLES = ['general', 'object', 'duration', 'payment', 'late', 'delivery', 'property', 'termination', 'withdrawal',
    'confidentiality', 'warranty', 'liability', 'disputes', 'terms', 'particular', 'signatures']
/** Number of an article when the contract has particular conditions */
export const articleNumber = (key: string) => CONTRACT_ARTICLES.indexOf(key) + 1

// Every ready-made option, the services it applies to and the article whose text it changes
export const CONTRACT_VARIANTS: { key: string, services: string[], article: string }[] = [
    { key: 'noMaintenance', services: ['web'], article: 'warranty' },
    { key: 'noPortfolio', services: ['web', 'video', 'repair'], article: 'property' },
]

const MAX_CLAUSES = 30
const MAX_LIBRARY = 60
const MAX_TITLE = 150
const MAX_TEXT = 5000

/** Keys of the options that apply to a service */
export const variantsFor = (serviceType: string) => CONTRACT_VARIANTS.filter(v => v.services.includes(serviceType)).map(v => v.key)

/** Article changed by an option (its key in CONTRACT_ARTICLES) */
export const variantArticle = (key: string) => CONTRACT_VARIANTS.find(v => v.key === key)?.article || ''

// A [part to fill in]: the innermost square brackets (a choice "[a [x] / b]" counts once its own parts are filled)
const PLACEHOLDER = /\[[^[\]\n]{1,200}\]/g

/** The [parts to fill in] of a text, in their order, without their brackets */
export const placeholdersOf = (text: string) => [...text.matchAll(PLACEHOLDER)].map(m => m[0].slice(1, -1))

/** How many [parts to fill in] a text still holds */
export const placeholderCount = (text: string) => placeholdersOf(text).length

/** The text with its index-th [part to fill in] replaced by the value */
export const fillPlaceholder = (text: string, index: number, value: string) => {
    let k = -1
    return text.replace(PLACEHOLDER, part => (++k === index ? value : part))
}

/** A text cut into plain parts and [parts to fill in] (gap: true), to show the latter in red */
export const textParts = (text: string) => {
    const parts: { text: string, gap: boolean }[] = []
    let last = 0
    for (const m of text.matchAll(PLACEHOLDER)) {
        if (m.index > last) parts.push({ text: text.slice(last, m.index), gap: false })
        parts.push({ text: m[0], gap: true })
        last = m.index + m[0].length
    }
    if (last < text.length) parts.push({ text: text.slice(last), gap: false })
    return parts
}

/** The ticked options of a contract that apply to its service (one ticked under another service is kept but ignored) */
export const activeVariants = (options: { serviceType?: string, variants?: unknown } = {}) => {
    const allowed = variantsFor(options.serviceType || 'web')
    return (Array.isArray(options.variants) ? options.variants : []).filter((key): key is string => allowed.includes(String(key)))
}

/** Known option keys only, once each */
export const cleanVariants = (list: unknown): string[] =>
    [...new Set((Array.isArray(list) ? list : []).map(String).filter(key => CONTRACT_VARIANTS.some(v => v.key === key)))]

const cleanText = (value: unknown, max: number) => String(value ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max)

/** Particular conditions as saved: a title or a text each (an empty one is dropped), capped in number and length */
export const cleanClauses = (list: unknown): ContractClause[] => (Array.isArray(list) ? list : [])
    .map((c: any) => ({ title: cleanText(c?.title, MAX_TITLE), text: cleanText(c?.text, MAX_TEXT) }))
    .filter(c => c.title || c.text)
    .slice(0, MAX_CLAUSES)

/** The library as saved (admin > Contract clauses): an id, a title and a text each */
export const cleanLibrary = (list: unknown): LibraryClause[] => (Array.isArray(list) ? list : [])
    .map((c: any, i: number) => ({ id: cleanText(c?.id, 40) || `clause-${i + 1}`, title: cleanText(c?.title, MAX_TITLE), text: cleanText(c?.text, MAX_TEXT) }))
    .filter(c => c.title && c.text)
    .slice(0, MAX_LIBRARY)

/** The starting library in a language (French when the language has none) */
export const defaultLibrary = (lang: string): LibraryClause[] =>
    (DEFAULT_CLAUSE_LIBRARY[lang] || DEFAULT_CLAUSE_LIBRARY.fr || []).map(c => ({ ...c }))

/** The saved library (JSON of the setting), or the starting one when it was never saved */
export const clauseLibrary = (saved: string | undefined, lang: string): LibraryClause[] => {
    if (!saved) return defaultLibrary(lang)
    try {
        return cleanLibrary(JSON.parse(saved))
    } catch {
        return defaultLibrary(lang)
    }
}

/** A text still holding a [placeholder] to replace (the library writes them between square brackets) */
export const hasPlaceholder = (text: string) => placeholderCount(text) > 0
