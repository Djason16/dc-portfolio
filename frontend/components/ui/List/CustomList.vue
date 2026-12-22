<!-- Titles and texts of a page (translation keys) with clickable emails, phone numbers and links: two columns split by a thin line, like
     the services of the home page, an icon in its mint square for each (utils/sectionIcons.ts). Legal pages: LegalLayout.vue -->
<template>
    <ul v-if="items.length" class="custom-list">
        <li v-for="(item, i) in items" :key="item.titleKey" v-reveal class="custom-list__item" :style="{ '--reveal-delay': `calc(var(--reveal-stagger) * ${i % 2})` }">
            <span class="custom-list__icon" aria-hidden="true"><i :class="sectionIcon(item.titleKey)"></i></span>
            <div>
                <component :is="titleTag" class="custom-list__title text-display-xs">
                    <span v-html="processText(withoutNumber(t(item.titleKey, item.dynamicData || dynamicData)), item.dynamicData || dynamicData)"></span>
                </component>
                <p class="custom-list__content text-body">
                    <span v-html="processText(t(item.contentKey, item.dynamicData || dynamicData), item.dynamicData || dynamicData)"></span>
                </p>
            </div>
        </li>
    </ul>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { useLang } from '@/composables/useLang'
import { keepTogether } from '@/utils/display'
import { sectionIcon } from '@/utils/sectionIcons'
import { linkify } from '@/utils/text'

const lang = useLang()
const { getTranslation: t } = lang
// Texts with clickable emails, phone numbers and links (utils/text.js)
const processText = (txt: string, vars?: Record<string, string>) => linkify(txt, vars, lang.getTranslation)
// "4. Title" -> "Title"
const withoutNumber = (txt: unknown) => keepTogether(String(txt ?? '').replace(/^\s*\d+\s*[.)-]\s*/, ''))

defineProps({
    // { titleKey, contentKey, dynamicData? }
    items: { type: Array as PropType<Record<string, any>[]>, default: () => [] },
    titleTag: { type: String, default: 'h2' },
    dynamicData: { type: Object as PropType<Record<string, any>>, default: () => ({}) },
})
</script>
