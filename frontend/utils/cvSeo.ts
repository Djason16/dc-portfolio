/*
 * How the CV (/cv, a PDF) is described to search engines, AI assistants and link previews: the same words in the PDF itself
 * (server/helpers/CvHelper.ts), its preview card (server/routes/cv.get.ts) and the structured data of the pages (schema.ts).
 */
export const cvTitle = (name: string) => `CV de ${name}, développeur web full-stack`

export const cvDescription = (name: string) =>
    `Le CV de ${name}, développeur web full-stack et monteur vidéo freelance : expériences, projets, Vue.js, Nuxt, PHP, SEO, AEO, GEO et AISO.`

export const CV_KEYWORDS = ['CV', 'développeur web full-stack', 'développeur freelance', 'Île-de-France', 'Vue.js', 'Nuxt', 'TypeScript', 'Node.js',
    'PHP', 'MySQL', 'SEO', 'AEO', 'GEO', 'AISO', 'montage vidéo']
