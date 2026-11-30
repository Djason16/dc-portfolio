<!-- Home page: sections rendered in order by SectionLayout -->
<template>
    <SectionLayout :sections="sections" />
</template>

<script setup lang="ts">
import SectionLayout from '@/components/ui/SectionLayout/SectionLayout.vue'
import AboutMe from '@/components/views/Index/AboutMe.vue'
import Contact from '@/components/views/Index/Contact.vue'
import Faq from '@/components/views/Index/Faq.vue'
import Hero from '@/components/views/Index/Hero.vue'
import LastProject from '@/components/views/Index/LastProject.vue'
import Services from '@/components/views/Index/Services.vue'
import Skills from '@/components/views/Index/Skills.vue'
import Tools from '@/components/views/Index/Tools.vue'
import { useSeo } from '@/composables/useSeo'

// Ordered list of the home page sections (components/views/Index)
const sections = [Hero, LastProject, AboutMe, Skills, Services, Tools, Faq, Contact]

// Title, description, Open Graph... updated when the language changes (utils/seo.js)
useSeo('index')
</script>
