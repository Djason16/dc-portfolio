<!-- City page « fiche de ville » (direction A, chosen by Djason on 2026-11-24): an editorial sheet. The town name very large
     and the ribbon of figures (CitySheetHero), then a magazine grid: each part has its number, icon and label in a narrow
     column that stays in sight, its text in a wide one; the questions, the call to action. Entrance: the lines of the title
     rise one after the other, the figures count up, each part slides in -->
<template>
    <article class="sheet" lang="fr">
        <CitySheetHero :crumbs="crumbs" :kicker="`${t('dirSheet')} · ${eyebrow}`" :title="title" :lead="page.lead" lang="fr" :facts="facts"
            :facts-label="t('cityFactsLabel', { name: city.name })">
            <template #actions><slot name="actions" /></template>
        </CitySheetHero>

        <!-- Summary: every part of the page -->
        <nav :aria-label="t('citySummary')">
            <ul class="sheet__summary">
                <li v-for="part in summary" :key="part.id"><a :href="`#part-${part.id}`" :title="part.title" class="sheet__summary-link text-label"><i :class="[part.icon, 'sheet__icon']" aria-hidden="true"></i>{{ part.label }}</a></li>
            </ul>
        </nav>

        <section v-for="(section, s) in page.sections" :id="`part-${section.id}`" :key="section.id" class="sheet__part" :aria-labelledby="`sheet-${section.id}`">
            <div v-reveal class="sheet__side">
                <span class="sheet__number text-numeral" aria-hidden="true">{{ padIndex(s) }}</span>
                <span class="eyebrow"><i :class="[sectionIcon(section.id), 'sheet__icon', 'text-normal']" aria-hidden="true"></i>{{ t(`citySection_${section.id}`) }}</span>
            </div>
            <div v-reveal="'group'" class="sheet__body">
                <h2 :id="`sheet-${section.id}`" class="text-display-m">{{ keepTogether(section.title) }}</h2>
                <p v-for="(paragraph, i) in section.paragraphs" :key="i" class="sheet__text text-body-l">{{ keepTogether(paragraph) }}</p>
                <CityBars v-if="section.id === 'economy'" :city="city" :label="t('cityBarsLabel', { name: city.name })" />
                <CityTrip v-if="section.id === 'travel'" :city="city" />
                <ul v-if="section.items?.length" class="sheet__items" :class="{ 'sheet__items--three': section.items.length === 3 }">
                    <li v-for="(item, i) in section.items" :key="i" class="sheet__item">
                        <i :class="[item.icon || STEP_ICONS[i % STEP_ICONS.length], 'sheet__item-icon', 'text-large']" aria-hidden="true"></i>
                        <div>
                            <h3 v-if="item.title" class="text-display-xs">{{ item.title }}</h3>
                            <p v-else class="sheet__step eyebrow">{{ t('citySheetStep', { n: i + 1 }) }}</p>
                            <p class="sheet__item-text text-body">{{ keepTogether(item.text) }}</p>
                        </div>
                    </li>
                </ul>
                <ul v-if="section.links?.length && section.id !== 'nearby'" class="sheet__links">
                    <li v-for="link in section.links" :key="link.label">
                        <a v-if="link.external" :href="link.to" :title="link.title" target="_blank" rel="noopener noreferrer" class="sheet__link text-label"><i class="fa-solid fa-folder-open sheet__icon" aria-hidden="true"></i>{{ link.label }} ↗</a>
                        <span v-else class="sheet__link text-label">{{ link.label }}</span>
                    </li>
                </ul>
            </div>
            <!-- The towns around and the map, on the whole width -->
            <CityNearby v-if="section.id === 'nearby'" :links="section.links ?? []"><template #map="{ active }"><slot name="map" :active="active" /></template></CityNearby>
        </section>

        <section id="part-faq" v-reveal class="sheet__part" aria-labelledby="sheet-faq">
            <div class="sheet__side">
                <span class="sheet__number text-numeral" aria-hidden="true">?</span>
                <span class="eyebrow"><i class="fa-solid fa-circle-question sheet__icon text-normal" aria-hidden="true"></i>{{ t('citySection_faq') }}</span>
            </div>
            <div class="sheet__body">
                <h2 id="sheet-faq" class="text-display-m">{{ page.faqTitle }}</h2>
                <FaqList :items="page.faq" id-prefix="sheet-faq" />
            </div>
        </section>

        <section v-reveal class="sheet__cta" aria-labelledby="sheet-cta">
            <h2 id="sheet-cta" class="text-display-l">{{ page.ctaTitle }}</h2>
            <p class="text-body-l">{{ page.ctaText }}</p>
            <div class="sheet__actions"><slot name="actions" /></div>
        </section>
    </article>
</template>

<script setup lang="ts">
import './city-sheet.css'
import './city-extras.css'
import type { PropType } from 'vue'
import { computed } from 'vue'
import FaqList from '@/components/ui/Faq/FaqList.vue'
import CityBars from './CityBars.vue'
import CityNearby from './CityNearby.vue'
import CitySheetHero from './CitySheetHero.vue'
import CityTrip from './CityTrip.vue'
import { useLang } from '@/composables/useLang'
import { padIndex } from '@/utils/display'
import { isBase, keepTogether, meetsInPerson } from '@/utils/cities/cityText'
import type { City, CityPage } from '@/utils/cities/cityTypes'

const props = defineProps({
    city: { type: Object as PropType<City>, required: true },
    page: { type: Object as PropType<CityPage>, required: true },
    title: { type: Object as PropType<{ before: string, name: string, after: string }>, required: true },
    eyebrow: { type: String, default: '' },
    crumbs: { type: Array as PropType<{ label: string, to?: string }[]>, required: true },
    facts: { type: Array as PropType<{ icon: string, label: string, value: string, note: string }[]>, default: () => [] },
})

const { getTranslation: t } = useLang()

// Icon of each part (meetings: a car when Djason comes on site, a camera when it is done by video)
const SECTION_ICONS: Record<string, string> = {
    economy: 'fa-solid fa-chart-column', sectors: 'fa-solid fa-briefcase', offer: 'fa-solid fa-laptop-code', trades: 'fa-solid fa-film', method: 'fa-solid fa-list-check',
    seo: 'fa-solid fa-magnifying-glass', manual: 'fa-solid fa-pen-nib', projects: 'fa-solid fa-folder-open', nearby: 'fa-solid fa-map-location-dot',
}
const sectionIcon = (id: string) => id === 'travel'
    ? (isBase(props.city) || (props.city.department_code !== '75' && meetsInPerson(props.city)) ? 'fa-solid fa-car' : 'fa-solid fa-video')
    : SECTION_ICONS[id] ?? 'fa-solid fa-circle'

// Links of the summary: every part in its order, the questions last
const summary = computed(() => [
    ...props.page.sections.map(section => ({ id: section.id, icon: sectionIcon(section.id), label: t(`citySection_${section.id}`), title: section.title })),
    { id: 'faq', icon: 'fa-solid fa-circle-question', label: t('citySection_faq'), title: props.page.faqTitle },
])

// Icons of the steps of the method, in order: talk, design, build, put online
const STEP_ICONS = ['fa-solid fa-comments', 'fa-solid fa-pen-ruler', 'fa-solid fa-code', 'fa-solid fa-rocket']
</script>
