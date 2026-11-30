<template>
    <!-- Home page: the usual questions before a project (data/faq.ts), in the style of the zone page: one part per trade, its
         number and icon in a narrow column that stays in sight, its questions and answers in the wide one, all readable -->
    <section id="faq" class="faq-section" aria-labelledby="faq-title">
        <SectionHead id="faq-title" reveal="split" :label="t('faqLabel')" :title="t('faqTitle')" :text="t('faqDescription')" />

        <div v-for="(group, g) in groups" :key="group.id" class="faq-part">
            <!-- Its own animation: the left column comes from the left, the right one from the right -->
            <div class="faq-part__side">
                <div v-reveal="'meet-left'" class="faq-part__mark">
                    <span class="faq-part__number text-numeral" aria-hidden="true">{{ padIndex(g) }}</span>
                    <h3 class="faq-part__label eyebrow"><i :class="[ICONS[group.id], 'faq-part__icon', 'text-normal']" aria-hidden="true"></i>{{ group.label }}</h3>
                </div>
            </div>
            <ul class="faq-part__items">
                <li v-for="(item, i) in group.items" :key="i" v-reveal="i % 2 ? 'meet-right' : 'meet-left'" class="faq-part__item">
                    <h4 class="faq-part__question text-display-xs">{{ item.q }}</h4>
                    <p class="faq-part__answer text-body">{{ item.a }}</p>
                </li>
            </ul>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionHead from '@/components/ui/SectionLayout/SectionHead.vue'
import { useLang } from '@/composables/useLang'
import { useSite } from '@/composables/useSite'
import { homeFaqGroups } from '@/data/faq'
import { padIndex } from '@/utils/display'

const { getTranslation: t } = useLang()
const site = useSite()

// Icon of each part (full classes: scripts/icons.mjs reads them here)
const ICONS: Record<string, string> = {
    web: 'fa-solid fa-code', video: 'fa-solid fa-film', repair: 'fa-solid fa-screwdriver-wrench', start: 'fa-solid fa-comments',
}

const groups = computed(() => homeFaqGroups(t, site as unknown as Record<string, string>))
</script>
