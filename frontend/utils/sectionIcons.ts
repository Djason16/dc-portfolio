/*
 * Icon of each text section of a page (CustomList), by the start of its translation key ("bookSection" + rank).
 * Full classes: scripts/icons.mjs reads them here.
 */
const ICONS: Record<string, string[]> = {
    book: ['fa-solid fa-circle-question', 'fa-solid fa-calendar-check', 'fa-solid fa-arrows-rotate'],
    login: ['fa-solid fa-folder-open', 'fa-solid fa-shield-halved', 'fa-solid fa-chart-column'],
    lounge: ['fa-solid fa-video', 'fa-solid fa-shield-halved', 'fa-solid fa-comments'],
    room: ['fa-solid fa-video', 'fa-solid fa-shield-halved', 'fa-solid fa-comments'],
    reset: ['fa-solid fa-key', 'fa-solid fa-shield-halved'],
    licenseManage: ['fa-solid fa-key', 'fa-solid fa-calendar-check', 'fa-solid fa-credit-card'],
    licenseThanks: ['fa-solid fa-envelope', 'fa-solid fa-calendar-check'],
    notFound: ['fa-solid fa-circle-question', 'fa-solid fa-arrows-rotate', 'fa-solid fa-comments', 'fa-solid fa-globe'],
    serverError: ['fa-solid fa-circle-question', 'fa-solid fa-arrows-rotate', 'fa-solid fa-comments'],
}

export const sectionIcon = (titleKey: string) => {
    const [, page = '', rank = ''] = titleKey.match(/^(.+)Section(\d+)Title$/) ?? []
    return ICONS[page]?.[Number(rank) - 1] ?? 'fa-solid fa-circle-question'
}
