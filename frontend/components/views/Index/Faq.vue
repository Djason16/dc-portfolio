<template>
    <!-- Home page: the usual questions before a project (data/faq.ts): one card per trade, its number, its name and its icon,
         then its questions, each opening its answer (FaqList); the last one ends with the booking.
         Phone: a conversation instead of the cards (FaqChat). Every answer stays in the HTML (hidden by CSS only): search engines and the FAQPage JSON-LD read them -->
    <section id="faq" class="faq-section" aria-labelledby="faq-title">
        <SectionHead id="faq-title" reveal="split" :label="t('faqLabel')" :title="t('faqTitle')" :text="t('faqDescription')" />

        <!-- Its own animation: the cards on the left come from the left, the others from the right -->
        <ul class="faq-cards">
            <li v-for="(group, g) in groups" :key="group.id" class="faq-cards__item">
                <article v-reveal="g % 2 ? 'meet-right' : 'meet-left'" class="faq-card">
                    <h3 class="faq-card__head">
                        <span class="faq-card__name eyebrow">{{ group.label }}</span>
                        <span class="faq-card__icon" aria-hidden="true"><i :class="ICONS[group.id]"></i></span>
                    </h3>
                    <FaqList :items="group.items" heading-tag="h4" :id-prefix="`faq-${group.id}`" />
                    <div v-if="group.id === 'start'" class="faq-card__other">
                        <p class="faq-card__text text-body">{{ t('faqOther') }}</p>
                        <HeroButton iconClass="fas fa-calendar-check" :label="t('cityBook')" :title="t('cityBookTitle')" :href="withTrailingSlash('/book')"
                            @click.exact.prevent="navigateTo(withTrailingSlash('/book'))" />
                    </div>
                </article>
            </li>
        </ul>

        <FaqChat :groups="groups" :icons="ICONS" />
    </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import FaqChat from '@/components/ui/Faq/FaqChat.vue'
import FaqList from '@/components/ui/Faq/FaqList.vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import SectionHead from '@/components/ui/SectionLayout/SectionHead.vue'
import { useLang } from '@/composables/useLang'
import { useSite } from '@/composables/useSite'
import { homeFaqGroups } from '@/data/faq'
import { withTrailingSlash } from '@/utils/pathHelpers'

const lang = useLang()
const { getTranslation: t } = lang
const site = useSite()

// Icon of each part (full classes: scripts/icons.mjs reads them here)
const ICONS: Record<string, string> = {
    web: 'fa-solid fa-code', video: 'fa-solid fa-film', repair: 'fa-solid fa-screwdriver-wrench', start: 'fa-solid fa-comments',
}

const groups = computed(() => homeFaqGroups(t, site as unknown as Record<string, string>, lang.current.value))
</script>
