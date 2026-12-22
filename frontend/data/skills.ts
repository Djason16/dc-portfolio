/*
 * Skills of the home page (components/views/Index/Skills.vue), one group per category (code: prefix of its cards, FE-01...);
 * the names of the groups and the descriptions of the tools are in plugins/translations/pages/index.js.
 */
const skill = (name: string, descriptionKey: string) => ({ name, descriptionKey })

// Tools shown first (Skills.vue), the ones clients ask about the most; every other one behind « See all »
export const MAIN_SKILLS = ['After Effects', 'Premiere Pro', 'DaVinci Resolve', 'Photoshop', 'Vue.js', 'Nuxt', 'TypeScript', 'React', 'PHP', 'Node.js', 'MySQL', 'Stripe']

export const skillGroups = [
    {
        id: 'video',
        code: 'PP',
        textKey: 'skillsCatVideoText',
        labelKey: 'skillsCatVideo',
        skills: [
            skill('After Effects', 'afterEffectsDescription'),
            skill('Premiere Pro', 'premiereDescription'),
            skill('DaVinci Resolve', 'davinciDescription'),
            skill('Cinema 4D', 'cinema4dDescription'),
            skill('Photoshop', 'photoshopDescription'),
            skill('Audition', 'auditionDescription'),
            skill('Media Encoder', 'mediaEncoderDescription'),
        ],
    },
    {
        id: 'front',
        code: 'FE',
        textKey: 'skillsCatFrontText',
        labelKey: 'skillsCatFront',
        skills: [
            skill('HTML5', 'html5Description'),
            skill('CSS3', 'css3Description'),
            skill('Sass', 'sassDescription'),
            skill('JavaScript', 'javascriptDescription'),
            skill('TypeScript', 'typescriptDescription'),
            skill('Vue.js', 'vueDescription'),
            skill('Nuxt', 'nuxtDescription'),
            skill('Pinia', 'piniaDescription'),
            skill('React', 'reactDescription'),
            skill('Next.js', 'nextDescription'),
            skill('Angular', 'angularDescription'),
            skill('Svelte', 'svelteDescription'),
            skill('Astro', 'astroDescription'),
            skill('SolidJS', 'solidDescription'),
            skill('Qwik', 'qwikDescription'),
            skill('Vite', 'viteDescription'),
            skill('GSAP', 'gsapDescription'),
            skill('Bootstrap', 'bootstrapDescription'),
            skill('Flutter', 'flutterDescription'),
        ],
    },
    {
        id: 'back',
        code: 'BE',
        textKey: 'skillsCatBackText',
        labelKey: 'skillsCatBack',
        skills: [
            skill('PHP', 'phpDescription'),
            skill('Laravel', 'laravelDescription'),
            skill('Symfony', 'symfonyDescription'),
            skill('Slim', 'slimDescription'),
            skill('Node.js', 'nodeDescription'),
            skill('Express', 'expressDescription'),
            skill('NestJS', 'nestDescription'),
            skill('AdonisJS', 'adonisDescription'),
            skill('Nitro', 'nitroDescription'),
            skill('MySQL', 'mysqlDescription'),
            skill('SQLite', 'sqliteDescription'),
            skill('Stripe', 'stripeDescription'),
        ],
    },
    {
        id: 'tools',
        code: 'OT',
        textKey: 'skillsCatToolsText',
        labelKey: 'skillsCatTools',
        skills: [
            skill('Git', 'gitDescription'),
            skill('GitHub', 'githubDescription'),
            skill('NPM', 'npmDescription'),
            skill('Composer', 'composerDescription'),
            skill('Postman', 'postmanDescription'),
            skill('PowerShell', 'powershellDescription'),
            skill('VS Code', 'vscodeDescription'),
            skill('Figma', 'figmaDescription'),
            skill('Notion', 'notionDescription'),
        ],
    },
    {
        id: 'hosting',
        code: 'HB',
        textKey: 'skillsCatHostingText',
        labelKey: 'skillsCatHosting',
        skills: [
            skill('Docker', 'dockerDescription'),
            skill('o2switch', 'o2switchDescription'),
            skill('Infomaniak', 'infomaniakDescription'),
            skill('OVH', 'ovhDescription'),
            skill('FileZilla', 'filezillaDescription'),
            skill('WordPress', 'wordpressDescription'),
        ],
    },
]
