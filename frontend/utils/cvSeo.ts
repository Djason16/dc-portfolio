/*
 * How the CV (/cv, a PDF) is described to search engines, AI assistants and link previews: the same words in the PDF itself
 * (server/helpers/CvHelper.ts), its preview card (server/routes/cv.get.ts) and the structured data of the pages (schema.ts).
 */
import { workArea } from './workArea'

export const cvTitle = (name: string) => `CV de ${name}, développeur web full-stack`

export const cvDescription = (name: string) =>
    `Le CV de ${name}, développeur web full-stack et monteur vidéo freelance : expériences, projets, Vue.js, Nuxt, PHP, SEO, AEO, GEO et AISO.`

// With the region of the address (admin > My info)
export const cvKeywords = (area: string | undefined) => ['CV', 'développeur web full-stack', 'développeur freelance', workArea(area, 'fr').region, 'Vue.js', 'Nuxt', 'TypeScript', 'Node.js',
    'PHP', 'MySQL', 'SEO', 'AEO', 'GEO', 'AISO', 'montage vidéo']
