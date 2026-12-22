// Questions of the home page (components/views/Index/Faq.vue and its FAQPage JSON-LD, utils/seo.ts), one part per trade;
// texts in plugins/translations/pages/faq.ts, editable from admin > Texts
import { workArea } from '@/utils/workArea'

const FAQ_GROUPS = [
    { id: 'web', labelKey: 'faqWeb', keys: ['faqPrice', 'faqTime', 'faqSeo', 'faqCare'] },
    { id: 'video', labelKey: 'faqVideo', keys: ['faqVideoWhat', 'faqVideoFlow', 'faqVideoEdits', 'faqVideoPrice'] },
    { id: 'repair', labelKey: 'faqRepair', keys: ['faqRepairWhat', 'faqRepairWho', 'faqRepairWarranty', 'faqRepairData'] },
    { id: 'start', labelKey: 'faqStartLabel', keys: ['faqWhere', 'faqStart'] },
]

type Translate = (key: string, values?: Record<string, string | number>) => string

// [{ id, label, items: [{ q, a }] }] in the current language
export const homeFaqGroups = (t: Translate, site: Record<string, string | undefined>, language: string) => {
    const values = { name: site.name ?? '', area: site.area ?? '', ...workArea(site.area, language) }
    return FAQ_GROUPS.map(group => ({
        id: group.id,
        label: t(group.labelKey),
        items: group.keys.map(key => ({ q: t(`${key}Q`, values), a: t(`${key}A`, values) })),
    }))
}

// Every question, in the order of the page
export const homeFaq = (t: Translate, site: Record<string, string | undefined>, language: string) => homeFaqGroups(t, site, language).flatMap(group => group.items)
