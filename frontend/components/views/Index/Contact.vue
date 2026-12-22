<template>
    <!--
        Home page: contact, the closing of the page. A very large title, the email as a giant link,
        a line with the phone, the city and the button, then the week as seven columns (today in mint).
    -->
    <section id="contact" class="contact-section" aria-labelledby="contact-title">
        <!-- Its own animation: the header drops from above, the email comes from the left, the details and the week drop one after the other -->
        <header v-reveal="'drop'" class="contact-section__head">
            <p class="eyebrow">{{ t('contactLabel') }}</p>
            <h2 id="contact-title" class="contact-section__title text-display-l">{{ t('contactTitle') }}</h2>
        </header>

        <!-- The email, very large: its line draws on hover, the arrow turns -->
        <a v-if="site.email" v-reveal="'from-left'" :href="`mailto:${site.email}`" class="contact-section__email text-display-m text-lowercase"
            :title="t('sendEmail', { email: site.email })">
            <span>{{ site.email }}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M6 18L18 6M8 6h10v10" /></svg>
        </a>

        <div v-reveal="'drop'" class="contact-section__row">
            <div v-if="site.phone" class="contact-section__item text-body-l">
                <span class="eyebrow">{{ t('phoneNumber') }}</span>
                <a :href="`tel:${site.phone.replace(/\s+/g, '')}`" :title="t('callPhone', { phone: site.phone })">{{ site.phone }}</a>
            </div>
            <div v-if="site.area" class="contact-section__item text-body-l">
                <span class="eyebrow">{{ t('aboutLocationLabel') }}</span>
                <!-- The towns where I work (city pages): /zone-intervention/ -->
                <NuxtLink :to="withTrailingSlash('/zone-intervention')" :title="t('footerZone')">{{ site.area }}</NuxtLink>
            </div>
            <!-- The same two buttons as the city pages: the booking page (a call, a video call, a meeting), then the email -->
            <div class="contact-section__actions">
                <HeroButton primary iconClass="fas fa-calendar-check" :label="t('cityBook')" :title="t('cityBookTitle')" :href="withTrailingSlash('/book')"
                    @click.exact.prevent="navigateTo(withTrailingSlash('/book'))" />
                <HeroButton v-if="site.email" iconClass="fas fa-envelope" :label="t('cityWrite')" :title="t('cityWriteTitle', { email: site.email })"
                    :href="`mailto:${site.email}`" />
            </div>
        </div>

        <!-- The week: one column per day, its hours or "closed", today in mint (admin > Availability) -->
        <!-- Its own animation: the days of the week drop into place one after the other -->
        <div v-reveal="'cascade'" class="contact-week">
            <div class="contact-week__head">
                <span class="eyebrow">{{ t('contactHours') }}</span>
                <span v-if="settings?.timezone" class="eyebrow contact-week__zone">{{ settings.timezone }}</span>
            </div>
            <!-- Closings going on or coming soon (admin > Availability) -->
            <div v-if="closings.length" class="contact-week__closings">
                <p class="contact-week__closed text-label">{{ t(closings.some(closing => closing.now) ? 'closingNow' : 'closedDay') }}</p>
                <p v-for="closing in closings" :key="closing.id" class="contact-week__dates text-body">{{ closing.text }}</p>
            </div>
            <ol class="contact-week__days">
                <li v-for="day in days" :key="day.key" :class="{ 'is-closed': !day.slot, 'is-today': day.date && day.date === date }">
                    <span class="contact-week__name text-label">{{ t(day.key) }} <time v-if="day.date" :datetime="day.date">{{ Number(day.date.slice(8)) }}</time></span>
                    <span class="contact-week__hours text-display-s">{{ day.slot ? day.slot.start : '—' }}</span>
                    <span v-if="day.slot" class="contact-week__end text-body-s">{{ day.slot.end }}</span>
                    <span v-else class="contact-week__end text-body-s">{{ t('closedDay') }}</span>
                </li>
            </ol>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useCalendar } from '@/composables/useCalendar'
import { useLang } from '@/composables/useLang'
import { onDataChange } from '@/composables/useLiveData'
import { useSite } from '@/composables/useSite'
import { useUnavailability } from '@/composables/useUnavailability'
import { addDays, closingText, isClosedOn, nearClosings } from '@/utils/availability'
import { dayKeyOf } from '@/utils/booking'
import { withTrailingSlash } from '@/utils/pathHelpers'

const lang = useLang()
const { getTranslation: t } = lang
const site = useSite()
const { settings, fetchSettings } = useCalendar()
const { periods, fetchPeriods } = useUnavailability()
// Day of the agenda ('YYYY-MM-DD'), in its own zone
const date = ref('')

// The hours in the HTML (without JavaScript, every day was read as closed), then read again in the browser
const load = async () => {
    await Promise.all([fetchSettings(), fetchPeriods()])
    date.value = dayKeyOf(Date.now(), settings.value?.timezone || 'Europe/Paris')
    return { settings: settings.value, periods: periods.value, date: date.value }
}
const { data: hours } = await useAsyncData('contact-hours', load)
if (hours.value && !date.value) {
    settings.value = hours.value.settings
    periods.value = hours.value.periods
    date.value = hours.value.date
}

// Monday to Sunday of this week, with the date and the hours of each day (none = closed, or a closing on that day)
const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const monday = computed(() => date.value && addDays(date.value, -((new Date(`${date.value}T12:00:00Z`).getUTCDay() + 6) % 7)))
const days = computed(() => DAY_KEYS.map((key, i) => {
    const day = monday.value && addDays(monday.value, i)
    return { key, date: day, slot: isClosedOn(periods.value, day) ? null : settings.value?.schedule?.[(i + 1) % 7] || null }
}))

const closings = computed(() => !date.value ? [] : nearClosings(periods.value, date.value).map(period => {
    const { key, values } = closingText(period, date.value, lang.current.value)
    return { id: period.id, now: period.startDate <= date.value, text: t(key, values) }
}))

onMounted(() => {
    load().catch(err => console.error('Failed to fetch the schedule:', err))
})
// A change of the admin (closings, schedule): shown at once
onDataChange(['dc_unavailability', 'dc_calendar_settings'], load)
</script>
