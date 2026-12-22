/*
 * Languages of the site, the first one is the default.
 * One language = no language buttons. Two or more = buttons at the bottom right of the page.
 * Kept apart from the texts (translations.ts): the browser gets this small file with the page, the texts later
 * (plugins/lang.ts)
 */
export const LANGUAGES: string[] = ['fr', 'en']

/*
 * A text with its {{values}} filled in. With a {{count}}, its optional plurals follow it: "{{count}} mission(s)" gives
 * "1 mission", "4 missions" (0 is singular in French, plural in English).
 */
export const fillText = (text: string, values: Record<string, string | number> = {}, language = LANGUAGES[0]): string => {
    const count = values.count === undefined ? NaN : Number(values.count)
    const plural = language === 'fr' ? count >= 2 : count !== 1
    return (Number.isNaN(count) ? text : text.replace(/(\p{L})\((s|x)\)/gu, (_match, letter: string, ending: string) => letter + (plural ? ending : '')))
        .replace(/\{\{\s*(\w+)\s*\}\}/g, (match: string, name: string) => String(values[name] ?? match))
}
