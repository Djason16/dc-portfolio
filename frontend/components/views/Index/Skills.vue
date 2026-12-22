<template>
    <!-- Home page: skills (data/skills.js and the ones added from the admin), one group per category: its header, then its tools as cards, one out of two set lower -->
    <!-- Every name of every group of tools the same size (--letters: the longest word of all of them, card-grid.css) -->
    <section id="skills" class="skills-section" aria-labelledby="skills-title" :style="{ '--letters': longestWord(groups.map(g => g.skills.map(s => s.name))) }">
        <SectionHead id="skills-title" :label="t('skillsLabel')" :title="t('skillsTitle')" :text="t('skillsDescription')" />

        <!-- The main tools first; every tool, by category, on demand (always in the HTML, for search engines) -->
        <SkillsGrid v-show="!expanded" :skills="mainSkills" />
        <div v-show="expanded" id="skills-all" class="skills-section__all">
            <SkillsGrid v-for="group in groups" :key="group.id" :code="group.code"
                :title="t(group.labelKey)" :text="t(group.textKey)" :skills="group.skills" />
        </div>

        <HeroButton class="skills-section__toggle" :iconClass="expanded ? 'fas fa-minus' : 'fas fa-plus'" :aria-expanded="expanded" aria-controls="skills-all"
            :label="expanded ? t('skillsLess') : t('skillsMore', { count: allSkills.length })" @click="toggle" />
    </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import SectionHead from '@/components/ui/SectionLayout/SectionHead.vue'
import { MAIN_SKILLS } from '@/data/skills'
import { longestWord, padIndex } from '@/utils/display'
import { scrollToSection } from '@/utils/scroll'
import SkillsGrid from '@/components/views/Index/SkillsGrid.vue'
import { useLang } from '@/composables/useLang'
import { useSkills } from '@/composables/useSkills'

const { getTranslation: t } = useLang()
// The skills of data/skills.js and the ones added from the admin: in the HTML for search engines, then again in the browser
const { groups, fetchSkills } = useSkills()
await callOnce('skills', fetchSkills)
onMounted(fetchSkills)

// Every tool with the code of its category (FE-06), then the main ones in the order of MAIN_SKILLS
const allSkills = computed(() => groups.value.flatMap(group => group.skills.map((skill, i) => ({ ...skill, tag: padIndex(i, group.code) }))))
const mainSkills = computed(() => MAIN_SKILLS.flatMap(name => allSkills.value.filter(skill => skill.name === name)))

// Folded again: back to the top of the section, which is much shorter
const expanded = ref(false)
const toggle = async () => {
    expanded.value = !expanded.value
    await nextTick()
    if (!expanded.value) scrollToSection('skills')
}
</script>
