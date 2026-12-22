<template>
    <!-- One category of tools: title and text on one line; then one card per tool (code, name),
         its description under it, in the card grid of the site (card-grid.css) -->
    <div class="skills-group">
        <div v-if="title" v-reveal="'group'" class="skills-group__head">
            <h3 class="skills-group__title text-display-m">{{ title }}</h3>
            <p class="skills-group__text text-body">{{ text }}</p>
        </div>

        <ul class="card-grid">
            <li v-for="(skill, i) in skills" :key="skill.name" v-reveal="'unfold'" class="skills-card"
                :style="{ '--reveal-delay': `calc(var(--reveal-stagger) * ${i % 6})` }">
                <div class="grid-card">
                    <span class="grid-card__code eyebrow">{{ skill.tag ?? padIndex(i, code) }}</span>
                    <!-- Right under the title of the section when the group has none -->
                    <component :is="title ? 'h4' : 'h3'" class="grid-card__name text-display-xs">{{ skill.name }}</component>
                </div>
                <p class="skills-card__text text-body-s">{{ skill.description ?? t(skill.descriptionKey) }}</p>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { padIndex } from '@/utils/display'
import { useLang } from '@/composables/useLang'

const { getTranslation: t } = useLang()

defineProps({
    // Prefix of the codes of the cards (FE-01...)
    code: { type: String, default: '' },
    // Without a title: the cards alone (the main tools)
    title: { type: String, default: '' },
    text: { type: String, default: '' },
    // { name, descriptionKey } (data/skills.js) or { name, description } (added from the admin)
    skills: { type: Array as PropType<Record<string, any>[]>, required: true },
})
</script>
