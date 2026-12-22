<!-- Legal pages (legal notice, terms, privacy, refunds, withdrawal): a document to read, unlike the other text pages (OtherSectionLayout).
     The five pages as tabs, the summary that follows the reading, then the document on its sheet: title, form
     (slot custom-content), numbered articles (the texts quote them: « article 4 des CGV »). The texts are only laid out, never changed:
     short paragraphs, their subject put forward, a model form as a letter (utils/paragraphs.ts). Look: legal-page.css, legal-document.css -->
<template>
    <div class="page-layout legal-page">
        <div class="page-layout__inner">
            <nav v-reveal class="legal-page__tabs" :aria-label="t('legalPages')">
                <ul>
                    <li v-for="page in LEGAL_PAGES" :key="page.key">
                        <NuxtLink :to="page.to" :title="t(page.key)" class="legal-page__tab text-label" :aria-current="current === page.to ? 'page' : undefined">{{ t(page.key) }}</NuxtLink>
                    </li>
                </ul>
            </nav>

            <div class="legal-page__grid">
                <LegalSummary :articles="articles" :reading="reading" @choose="goTo" />

                <div class="legal-page__sheet">
                    <!-- Letterhead, on paper only (legal-print.css) -->
                    <div class="legal-page__letterhead" aria-hidden="true">
                        <p class="text-display-s">{{ site.name }}</p>
                        <p>{{ site.address }}<br>SIRET {{ site.siret }}</p>
                        <p>{{ site.email }}<br>{{ site.phone }}</p>
                        <p>{{ t('legalPrinted') }}<br>{{ today }}</p>
                    </div>
                    <header v-reveal="'article'" class="legal-page__head">
                        <h1 class="legal-page__title text-display-l">{{ t(pageTitleKey, dynamicData) }}</h1>
                        <p class="legal-page__intro text-body-l"><span v-html="linked(t(pageSubtitleKey, dynamicData))"></span></p>
                        <div class="legal-page__actions"><button type="button" class="legal-page__print text-label" :title="t('legalPrint')" @click="print"><i class="fa-solid fa-print" aria-hidden="true"></i>{{ t('legalPrint') }}</button></div>
                    </header>

                    <div v-if="$slots['custom-content']" v-reveal="'article'" class="legal-page__panel"><slot name="custom-content" /></div>

                    <section v-for="(article, i) in articles" :id="article.id" :key="article.id" v-reveal="'article'" class="legal-page__article" :aria-labelledby="`${article.id}-title`">
                        <p class="legal-page__number eyebrow">{{ t('legalArticle', { n: i + 1 }) }}</p>
                        <h2 :id="`${article.id}-title`" class="legal-page__subtitle text-display-s">{{ article.title }}</h2>
                        <p v-for="(paragraph, p) in article.paragraphs" :key="p" class="text-body-l">
                            <strong v-if="paragraph.subject" class="legal-page__subject">{{ paragraph.subject }}</strong><span v-html="linked(paragraph.text)"></span>
                        </p>
                        <LegalModel v-if="article.model" :lines="article.model" />
                    </section>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import LegalModel from '@/components/ui/Legal/LegalModel.vue'
import LegalSummary from '@/components/ui/Legal/LegalSummary.vue'
import { useLang } from '@/composables/useLang'
import { useSite } from '@/composables/useSite'
import { keepTogether } from '@/utils/display'
import { LEGAL_PAGES } from '@/utils/legalPages'
import { modelOf, paragraphsOf, subjectOf } from '@/utils/paragraphs'
import { withTrailingSlash } from '@/utils/pathHelpers'
import { linkify } from '@/utils/text'

const props = defineProps({
    pageTitleKey: { type: String, required: true },
    pageSubtitleKey: { type: String, required: true },
    // { titleKey, contentKey }
    sections: { type: Array as PropType<{ titleKey: string, contentKey: string }[]>, required: true },
    dynamicData: { type: Object as PropType<Record<string, any>>, default: () => ({}) },
})

const lang = useLang()
const { getTranslation: t } = lang
const site = useSite()
const route = useRoute()
const current = computed(() => withTrailingSlash(route.path))

// Clickable emails, phone numbers and links (utils/text.ts); the reference of an article never cut ("article L.221-18")
const linked = (text: string) => linkify(text.replace(/\b([Aa]rticles?) (?=[LRD]\.|\d)/g, '$1\u00a0'), props.dynamicData, lang.getTranslation)

const articles = computed(() => props.sections.map((section, i) => {
    const content = t(section.contentKey, props.dynamicData)
    const model = modelOf(content)
    return {
        id: `article-${i + 1}`,
        // "4. Title" -> "Title": its number is written above it
        title: keepTogether(t(section.titleKey, props.dynamicData).replace(/^\s*\d+\s*[.)-]\s*/, '')).replace('post-production', 'post-\u2060production'),
        paragraphs: paragraphsOf(model?.before ?? content).map(paragraph => {
            const [subject, text] = subjectOf(paragraph) ?? ['', paragraph]
            return { subject, text }
        }),
        model: model?.lines,
    }
}))

const goTo = (id: string) => {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' })
}

// To keep the terms accepted with an order (print style: legal-document.css)
const today = ref('')
const datePaper = () => { today.value = new Date().toLocaleDateString(lang.current.value === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) }
const print = () => window.print()

// Article being read: the last one that has reached the place where a click in the summary puts it (none before the first)
const reading = ref('')
let frame = 0
const follow = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
        const passed = articles.value.filter(({ id }) => {
            const el = document.getElementById(id)
            return el && el.getBoundingClientRect().top < parseFloat(getComputedStyle(el).scrollMarginTop) + 40
        })
        reading.value = passed.at(-1)?.id ?? ''
    })
}
onMounted(() => {
    follow()
    datePaper()
    window.addEventListener('beforeprint', datePaper)
    window.addEventListener('scroll', follow, { passive: true })
})
onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', follow)
    window.removeEventListener('beforeprint', datePaper)
})
</script>
