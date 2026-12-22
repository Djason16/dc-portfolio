/*
 * A long text of a legal page cut into short paragraphs, at the end of a sentence only: not a word is changed.
 *   paragraphsOf('Sentence one. Sentence two...') -> ['Sentence one. Sentence two.', '...']
 * A new subject ("Pour les...", "En cas...") starts its own paragraph; a quote is never cut.
 */
const LONG = 230
const SHORT = 80
const NEW_SUBJECT = /^(?:Pour (?:les|le|la|un|une|votre|exercer|renouveler)|En cas|Si |Garanties|Attention|For |If |In case|Legal guarantee|Commercial guarantee)/

export const paragraphsOf = (text: string): string[] => {
    const sentences = text.split(/(?<=[.!?»])\s+(?=[A-ZÀÂÇÉÈÊÎÔ«])/)
    const paragraphs: string[] = []
    let current = ''
    for (const sentence of sentences) {
        const quoting = (current.match(/«/g)?.length ?? 0) > (current.match(/»/g)?.length ?? 0)
        const cut = current && !quoting && (current.length >= LONG || (current.length >= SHORT && NEW_SUBJECT.test(sentence)))
        if (cut) paragraphs.push(current)
        current = cut || !current ? sentence : `${current} ${sentence}`
    }
    return current ? [...paragraphs, current] : paragraphs
}

/*
 * The subject at the start of a paragraph ("Pour les sites web", "Garanties légales"), to put forward: [subject, rest], or null
 */
const SUBJECT = /^((?:Pour (?:les|la|le|un|une) |En cas de |Garanties? |For (?:the )?|In case of |(?:Legal|Commercial) guarantees?)[^,.:;()]{0,60}?)(?=\s?[,:])/
export const subjectOf = (paragraph: string): [string, string] | null => {
    const subject = paragraph.match(SUBJECT)?.[1]
    return subject && subject.length < 64 ? [subject, paragraph.slice(subject.length)] : null
}

/*
 * A form to copy, quoted at the end of a text (model withdrawal form): what comes before it, then its lines, one per blank ("Date : …"). Null: no form
 */
export const modelOf = (text: string): { before: string, lines: string[] } | null => {
    const [, before, body] = text.match(/^([^«“]*?)\s*[«“]\s*([^»”]*…[^»”]*?)\s*[»”]\.?$/) ?? []
    if (!before || !body) return null
    const [first = '', ...blanks] = body.split(/(?<=…)\s+/)
    const cut = first.lastIndexOf('. ') + 1
    return { before, lines: [first.slice(0, cut), first.slice(cut).trim(), ...blanks].filter(Boolean) }
}
