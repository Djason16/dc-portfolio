import { computed } from 'vue'
import { useReviews } from './useReviews'

/*
 * Sections of the home page that have a link, in the order of the page (pages/index.vue):
 *   const { sections, headerLinks } = useHomeSections()
 *   sections      every one: footer, full screen menu of tablets and phones, section on screen
 *   headerLinks   the links of the wide header: short names, "Profile" for both About me and Skills
 * The reviews only while they are on the page (admin > Reviews).
 */
const SECTIONS = [
    { id: 'projects', translationKey: 'lastProjects' },
    { id: 'services', translationKey: 'servicesTitle' },
    { id: 'reviews', translationKey: 'reviewsLabel' },
    { id: 'about-me', translationKey: 'aboutMe' },
    { id: 'skills', translationKey: 'skillsTitle' },
    { id: 'tools', translationKey: 'toolsLabel' },
    { id: 'faq', translationKey: 'faqNav' },
    { id: 'contact', translationKey: 'contactLabel' },
]
const HEADER_LINKS = [
    { id: 'projects', translationKey: 'navProjects', sections: ['projects'] },
    { id: 'services', translationKey: 'servicesTitle', sections: ['services'] },
    { id: 'reviews', translationKey: 'navReviews', sections: ['reviews'] },
    { id: 'about-me', translationKey: 'navProfile', sections: ['about-me', 'skills'] },
    { id: 'tools', translationKey: 'navTools', sections: ['tools'] },
    { id: 'faq', translationKey: 'faqNav', sections: ['faq'] },
    { id: 'contact', translationKey: 'contactLabel', sections: ['contact'] },
]

export const useHomeSections = () => {
    const { reviews } = useReviews()
    const onPage = ({ id }: { id: string }) => id !== 'reviews' || reviews.value.reviews.length > 0
    return { sections: computed(() => SECTIONS.filter(onPage)), headerLinks: computed(() => HEADER_LINKS.filter(onPage)) }
}
