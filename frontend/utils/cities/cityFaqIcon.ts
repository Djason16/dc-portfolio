/*
 * Icon of a question of a city page, from its words (the questions come from the data, the admin and each city): the first topic
 * found wins, the most precise ones first. Full classes: scripts/icons.mjs reads them here.
 */
const TOPICS: [RegExp, string][] = [
    [/coûte|prix|tarif|devis/i, 'fa-solid fa-tags'],
    [/combien de temps|quand|délai|prêt/i, 'fa-solid fa-clock'],
    [/maintenance|s[’']occupe du site|après sa mise en ligne/i, 'fa-solid fa-shield-halved'],
    [/héberg|nom de domaine/i, 'fa-solid fa-server'],
    [/réserv|payer|paiement/i, 'fa-solid fa-calendar-check'],
    [/mobile|téléphones/i, 'fa-solid fa-mobile-screen'],
    [/google|référenc|recherches|visible/i, 'fa-solid fa-magnifying-glass'],
    [/moderniser|refaire|refonte|déjà un site/i, 'fa-solid fa-arrows-rotate'],
    [/mettre à jour|modifier|changer/i, 'fa-solid fa-pen'],
    [/visio|distance|rencontrer|déplacer|rendez-vous/i, 'fa-solid fa-video'],
    [/secteur|activité|métier/i, 'fa-solid fa-briefcase'],
    [/autour|à côté|installé|intervenez|commune/i, 'fa-solid fa-location-dot'],
]

export const faqIcon = (question: string) => TOPICS.find(([words]) => words.test(question))?.[1] ?? 'fa-solid fa-circle-question'
