<template>
    <!-- Logo and navigation links of the header -->
    <div class="header-top">
        <div class="header-top__content">
            <!-- Logo linking to home -->
            <div class="header-top__title">
                <NuxtLink to="/" class="header-top__logo-link"
                    :title="`${siteName} - ${t('home')}`">
                    <AppImage :src="logoPath" :alt="siteName" :title="`${siteName} - ${t('home')}`"
                        class="header-top__logo" width="561" height="157" priority :fallback="''" />
                </NuxtLink>
            </div>

            <!-- Links to the sections of the home page, in the middle -->
            <nav class="header-top__nav" role="navigation" aria-label="Main Navigation">
                <NavLink v-if="isHomePage" v-for="item in headerItems" :key="item.id" :id="item.id"
                    :active="item.sections.includes(activeSection)" :title="t(item.translationKey)">
                    {{ t(item.translationKey) }}
                </NavLink>
            </nav>

            <!-- Tablets and phones: one button opens the full screen menu -->
            <button type="button" class="header-top__menu text-label" :aria-expanded="menuOpen" aria-controls="mobile-menu"
                @click="menuOpen = !menuOpen">
                {{ menuOpen ? t('close') : t('menu') }}
                <span class="header-top__burger" :class="{ 'is-open': menuOpen }" aria-hidden="true"><span></span><span></span></span>
            </button>

            <!-- Payment link on the right -->
            <NuxtLink :to="withTrailingSlash('/pay-me')" class="nav-link header-top__pay text-label" :title="t('payMe')">
                {{ t('payMe') }}
            </NuxtLink>
        </div>

        <MobileMenu :open="menuOpen" :items="homeNavItems" @close="menuOpen = false" />
    </div>
</template>

<script setup lang="ts">
import AppImage from '@/components/ui/Image/AppImage.vue'
import { useLang } from '@/composables/useLang'
import { useSite } from '@/composables/useSite'
import { withTrailingSlash } from '@/utils/pathHelpers'
import { pageChanging, waitFor } from '@/utils/scroll'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import NavLink from '@/components/ui/Nav/NavLink.vue'
import MobileMenu from './MobileMenu.vue'

const { getTranslation: t } = useLang()

const router = useRouter()
const site = useSite()

const logoPath = '/images/main_logo_light.webp'
// Name of the logo, also while the settings of the site are not loaded yet (or the API cannot be reached)
const siteName = computed(() => site.name || 'Djason CHERY')

// Only show homepage links on the root route
const isHomePage = computed(() => router.currentRoute.value.path === '/')

// Every section of the home page, in order (full screen menu of tablets and phones, section on screen)
const homeNavItems = [
    { id: 'projects', translationKey: 'lastProjects', label: 'Projects' },
    { id: 'about-me', translationKey: 'aboutMe', label: 'About Me' },
    { id: 'skills', translationKey: 'skillsTitle', label: 'Skills' },
    { id: 'services', translationKey: 'servicesTitle', label: 'Services' },
    { id: 'tools', translationKey: 'toolsLabel', label: 'Tools' },
    { id: 'faq', translationKey: 'faqNav', label: 'FAQ' },
    { id: 'contact', translationKey: 'contactLabel', label: 'Contact' }
]

// Links of the header: short names, "Profile" for both About me and Skills (the links of a wide bar stay easy to read)
const headerItems = [
    { id: 'projects', translationKey: 'navProjects', sections: ['projects'] },
    { id: 'about-me', translationKey: 'navProfile', sections: ['about-me', 'skills'] },
    { id: 'services', translationKey: 'servicesTitle', sections: ['services'] },
    { id: 'tools', translationKey: 'navTools', sections: ['tools'] },
    { id: 'faq', translationKey: 'faqNav', sections: ['faq'] },
    { id: 'contact', translationKey: 'contactLabel', sections: ['contact'] }
]

// Section in the middle of the screen: its link is highlighted
// Full screen menu of tablets and phones
const menuOpen = ref(false)

const activeSection = ref('')
let observer: IntersectionObserver | null = null
// Back on the home page from another page, its sections only exist once the change of page has faded (out-in, longer
// than a fixed delay): the observer waits for them, otherwise it watches nothing and no section link is ever current
const watchSections = async () => {
    observer?.disconnect()
    observer = null
    activeSection.value = ''
    if (!isHomePage.value) return
    const ids = homeNavItems.map(item => item.id)
    await waitFor(() => !pageChanging() && ids.every(id => document.getElementById(id)))
    if (!isHomePage.value || observer) return
    observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) activeSection.value = entry.target.id
    }, { rootMargin: '-45% 0px -50% 0px' })
    ids.forEach(id => { const el = document.getElementById(id); if (el) observer?.observe(el) })
}
onMounted(watchSections)
watch(isHomePage, watchSections)
onUnmounted(() => observer?.disconnect())
</script>
