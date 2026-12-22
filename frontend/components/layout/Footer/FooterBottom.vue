<template>
    <!-- Footer: the name and a short text, then the sections, contact, social links and legal pages; a last line -->
    <div class="footer-bottom">
        <div class="footer-main text-body">
            <div class="footer-brand">
                <p class="footer-brand__name text-display-m">{{ site.name }}</p>
                <p class="footer-brand__text text-body">{{ t('footerBrandText') }}</p>
            </div>

            <!-- Sections of the home page (Contact has its own column) -->
            <nav class="footer-column" :aria-label="t('footerNavTitle')">
                <p class="eyebrow footer-column__title">{{ t('footerNavTitle') }}</p>
                <a v-for="item in sections" :key="item.id" :href="`/#${item.id}`" :title="t(item.translationKey)" @click.prevent="goTo(item.id)">{{ t(item.translationKey) }}</a>
            </nav>

            <!-- How to reach him, where he works, then the pages to book and to pay -->
            <div class="footer-column">
                <p class="eyebrow footer-column__title">{{ t('footerContactTitle') }}</p>
                <a v-if="site.email" :href="`mailto:${site.email}`" :title="site.email">{{ site.email }}</a>
                <a v-if="site.phone" :href="`tel:${site.phone.replace(/\s+/g, '')}`" :title="site.phone">{{ site.phone }}</a>
                <p v-if="site.area">{{ site.area }}</p>
                <NuxtLink :to="withTrailingSlash('/zone-intervention')" :title="t('footerZone')">{{ t('footerZone') }}</NuxtLink>
                <NuxtLink :to="withTrailingSlash('/book')" :title="t('book')">{{ t('book') }}</NuxtLink>
                <NuxtLink :to="withTrailingSlash('/pay-me')" :title="t('payMe')">{{ t('payMe') }}</NuxtLink>
            </div>

            <!-- Social links (admin > My info), in their order -->
            <nav v-if="socials.length" class="footer-column" :aria-label="t('footerSocialTitle')">
                <p class="eyebrow footer-column__title">{{ t('footerSocialTitle') }}</p>
                <a v-for="(social, i) in socials" :key="i" :href="social.url" :title="social.title" target="_blank" rel="noopener noreferrer">{{ social.label }}</a>
            </nav>

            <!-- Legal pages only -->
            <nav class="footer-column" :aria-label="t('footerLegalTitle')">
                <p class="eyebrow footer-column__title">{{ t('footerLegalTitle') }}</p>
                <NuxtLink v-for="link in legalLinks" :key="link.translationKey" :to="link.to" :title="t(link.translationKey)">{{ t(link.translationKey) }}</NuxtLink>
            </nav>
        </div>

        <!-- Last line: copyright on the left, cookie settings and login in the middle, jobs on the right -->
        <div class="footer-bar text-label">
            <p>&copy; {{ currentYear }} {{ site.name }}</p>
            <div class="footer-bar__links">
                <!-- Shows the cookie banner again to change the choice (stores/userPreferences.js) -->
                <button type="button" class="footer-link" @click="userPreferences.openSettings()">{{ t('prefsSettings') }}</button>
                <!-- "Login" or "Admin": only after the page is hydrated (the server does not know the session) -->
                <template v-if="mounted && authChecked">
                    <NuxtLink v-if="!isAuthenticated" :to="withTrailingSlash('/login')" :title="t('loginLink')">{{ t('loginLink') }}</NuxtLink>
                    <NuxtLink v-else :to="withTrailingSlash('/admin')" :title="t('adminLink')">{{ t('adminLink') }}</NuxtLink>
                </template>
            </div>
            <p>{{ t('heroJobs') }}</p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { useLang } from '@/composables/useLang'
import { useHomeSections } from '@/composables/useHomeSections'
import { useReviews } from '@/composables/useReviews'
import { useSite } from '@/composables/useSite'
import { useUserPreferencesStore } from '@/stores/userPreferences'
import { withTrailingSlash } from '@/utils/pathHelpers'
import { goToSection } from '@/utils/scroll'
import { socialLabelOf, socialLinksOf } from '@/utils/socialNetworks'

const { getTranslation: t } = useLang()
const site = useSite()
const { isAuthenticated, authChecked } = useAuth()
const userPreferences = useUserPreferencesStore()

const mounted = ref(false)
onMounted(() => { mounted.value = true })

const currentYear = new Date().getFullYear()
const router = useRouter()

// Sections of the home page (the same as the full screen menu, without Contact); the other pages ask here whether there are reviews
const { sections: homeSections } = useHomeSections()
const sections = computed(() => homeSections.value.filter(({ id }) => id !== 'contact'))
const { fetchReviews } = useReviews()
onMounted(() => { if (router.currentRoute.value.path !== '/') fetchReviews() })

// Goes to the home page if needed, then to the section (utils/scroll.js)
const goTo = (id: string) => goToSection(router, id)

// Social links of admin > My info, in their order (utils/socialNetworks.ts); the title says where the link goes
const socials = computed(() => socialLinksOf(site.socialLinks).map(link => {
    const label = socialLabelOf(link)
    return { url: link.url, label, title: t(`socialTitle_${link.network}`, { label }) }
}))

// Legal pages
const legalLinks = [
    { to: withTrailingSlash('/legal'), translationKey: 'legal' },
    { to: withTrailingSlash('/terms'), translationKey: 'terms' },
    { to: withTrailingSlash('/privacy'), translationKey: 'privacy' },
    { to: withTrailingSlash('/refund-policy'), translationKey: 'refundPolicy' },
    // Online withdrawal of a consumer (art. L.221-21 of the French Consumer Code)
    { to: withTrailingSlash('/withdrawal'), translationKey: 'withdrawal' },
]
</script>

<style scoped src="./footer.css"></style>
