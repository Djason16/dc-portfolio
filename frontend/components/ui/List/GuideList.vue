<!-- Guide under the form of a page (payment, admin): what follows in order on a line of steps, the rest as a subject and its answer,
     then the way to get help. Parts: utils/pageGuides.ts, look: assets/css/components/guide-list.css -->
<template>
    <div class="guide">
        <section v-for="part in guide.parts" :key="part.name" class="guide__part" :class="`guide__part--${part.kind}`">
            <div v-if="part.kind !== 'panel'" v-reveal class="guide__head">
                <h2 class="guide__title text-display-s">{{ text(`${part.name}Title`) }}</h2>
                <p v-if="part.note" class="guide__note text-body-s">{{ text(`${part.name}Note`) }}</p>
            </div>

            <ol v-if="part.kind === 'steps'" class="guide__steps" :style="{ '--steps': part.items?.length }">
                <li v-for="(item, i) in part.items" :key="item.name" v-reveal="'path'" class="guide__step" :style="{ '--reveal-delay': `calc(var(--reveal-stagger) * ${i})` }">
                    <span class="guide__icon" aria-hidden="true"><i :class="item.icon"></i></span>
                    <div>
                        <h3 class="guide__name text-display-xs">{{ text(`${item.name}Title`) }}</h3>
                        <p class="guide__text text-body"><span v-html="linked(text(`${item.name}Text`))"></span></p>
                        <button v-if="item.open" type="button" class="guide__open text-label" :title="lang.getTranslation(item.open)" @click="emit('open', item.open, $event)">{{ lang.getTranslation(item.open) }} <span aria-hidden="true">→</span></button>
                    </div>
                </li>
            </ol>

            <ul v-else-if="part.kind === 'rows'" class="guide__rows">
                <li v-for="item in part.items" :key="item.name" v-reveal class="guide__row">
                    <h3 class="guide__name text-display-xs">{{ text(`${item.name}Title`) }}</h3>
                    <div class="guide__answer">
                        <p v-for="(paragraph, p) in paragraphsOf(text(`${item.name}Text`))" :key="p" class="guide__text" :class="item.lead ? 'guide__text--lead text-body-l' : 'text-body'"><span v-html="linked(paragraph)"></span></p>
                        <button v-if="item.open" type="button" class="guide__open text-label" :title="lang.getTranslation(item.open)" @click="emit('open', item.open, $event)">{{ lang.getTranslation(item.open) }} <span aria-hidden="true">→</span></button>
                    </div>
                </li>
            </ul>

            <!-- Help: the whole panel comes closer, then its words and its buttons rise one after the other -->
            <div v-else v-reveal="'zoom'" class="guide__panel">
                <h2 class="guide__title text-display-s">{{ text(`${part.name}Title`) }}</h2>
                <div v-reveal="'group'">
                    <p class="guide__text text-body-l"><span v-html="linked(text(`${part.name}Text`))"></span></p>
                    <div class="guide__contact">
                        <HeroButton v-if="dynamicData.email" primary :href="`mailto:${dynamicData.email}`" iconClass="fa-solid fa-envelope" :label="text(`${part.name}Write`)" :title="lang.getTranslation('sendEmail', { email: dynamicData.email })" />
                        <HeroButton v-if="dynamicData.phone" :href="`tel:${dynamicData.phone.replace(/[^\d+]/g, '')}`" iconClass="fa-solid fa-phone" :label="text(`${part.name}Call`)" :title="lang.getTranslation('callPhone', { phone: dynamicData.phone })" />
                    </div>
                </div>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useLang } from '@/composables/useLang'
import { keepTogether } from '@/utils/display'
import type { Guide } from '@/utils/pageGuides'
import { paragraphsOf } from '@/utils/paragraphs'
import { linkify } from '@/utils/text'

const props = defineProps({
    guide: { type: Object as PropType<Guide>, required: true },
    // Values of the texts ({{email}}, {{phone}}...)
    dynamicData: { type: Object as PropType<Record<string, any>>, default: () => ({}) },
})

// A button of the guide: its key and the click (GUIDE_TOOLS)
const emit = defineEmits<{ open: [key: string, event: Event] }>()

const lang = useLang()
const text = (name: string) => keepTogether(lang.getTranslation(`${props.guide.prefix}${name}`, props.dynamicData))
// Clickable emails, phone numbers and links (utils/text.ts)
const linked = (content: string) => linkify(content, props.dynamicData, lang.getTranslation)
</script>
