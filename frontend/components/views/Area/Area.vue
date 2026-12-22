<!-- Zone page (/zone-intervention/), a « fiche » like the city pages (city-sheet.css): the title very large and the ribbon of
     figures of the zone, the three trades, then the published cities as an editorial index (filter by department) beside
     the map that stays in sight, the call to action. No city yet: a short text and the call to action. Look: area.css -->
<template>
    <div class="city-page">
        <article class="sheet">
            <CitySheetHero :crumbs="[{ label: t('cityHome'), to: '/' }, { label: t('cityZone') }]" :kicker="kicker" long
                :title="{ before: t('zoneBefore'), name: t('zoneTitle'), after: joinNames(groups.map(group => group.name)) }"
                :lead="!cities.length ? t('zoneLeadEmpty', place) : base ? t('zoneLead', { base: baseText, ...place }) : t('zoneLeadNoBase', place)" :facts="facts" :facts-label="t('zoneTitle')">
                <template #actions>
                    <HeroButton primary iconClass="fas fa-calendar-check" :label="t('cityBook')" :title="t('cityBookTitle')" href="/book/" />
                    <HeroButton v-if="site.email" iconClass="fas fa-envelope" :label="t('cityWrite')" :title="t('cityWriteTitle', { email: site.email })"
                        :href="`mailto:${site.email}`" />
                </template>
            </CitySheetHero>

            <section v-reveal class="sheet__part" aria-labelledby="zone-trades">
                <div class="sheet__side">
                    <span class="eyebrow"><i class="fa-solid fa-briefcase sheet__icon text-normal" aria-hidden="true"></i>{{ t('zoneTradesLabel') }}</span>
                </div>
                <div class="sheet__body">
                    <h2 id="zone-trades" class="text-display-m">{{ t('zoneTradesTitle') }}</h2>
                    <ul class="zone-trades">
                        <li v-for="trade in TRADES" :key="trade.title" class="zone-trade">
                            <i :class="[trade.icon, 'sheet__item-icon', 'text-large']" aria-hidden="true"></i>
                            <h3 class="text-display-xs">{{ t(trade.title) }}</h3>
                            <p class="sheet__item-text text-body">{{ t(trade.text) }}</p>
                        </li>
                    </ul>
                </div>
            </section>

            <section class="zone-explorer" aria-labelledby="zone-cities">
                <header v-reveal class="zone-explorer__head">
                    <div class="sheet__side zone-explorer__side">
                        <span class="eyebrow"><i class="fa-solid fa-city sheet__icon text-normal" aria-hidden="true"></i>{{ t('zoneCitiesLabel') }}</span>
                    </div>
                    <div class="sheet__body">
                        <h2 id="zone-cities" class="text-display-m">{{ t('zoneCitiesTitle') }}</h2>
                        <p class="sheet__text text-body-l">{{ cities.length ? t('zoneElsewhere') : t('zoneEmpty') }}</p>

                        <!-- Filter by department: the hidden rows stay in the page (search engines read them all) -->
                        <ul v-if="groups.length > 1" class="zone-filters" :aria-label="t('zoneFilterLabel')">
                            <li v-for="group in [{ code: '', name: t('zoneFilterAll') }, ...groups]" :key="group.code">
                                <button type="button" class="zone-filter text-label" :aria-pressed="filter === group.code" @click="filter = group.code">
                                    {{ group.code ? `${group.name} (${group.code})` : group.name }}
                                </button>
                            </li>
                        </ul>
                    </div>
                </header>

                <!-- The list, and the map that stays in sight beside it: the town under the mouse or the focus lights up on it -->
                <div v-if="cities.length" class="zone-explorer__grid">
                    <ol class="zone-index">
                        <li v-for="(city, i) in cities" v-show="!filter || city.department_code === filter" :key="city.slug" v-reveal class="zone-index__item">
                            <NuxtLink :to="`/creation-site-internet/${city.slug}/`" :title="t('zoneCityLink', { name: city.name })" class="zone-index__link"
                                @mouseenter="active = city.name" @focus="active = city.name" @blur="active = ''" @mouseleave="active = ''">
                                <span class="zone-index__name">
                                    <span class="text-display-s">{{ city.name }}</span>
                                    <span class="zone-index__code text-label">{{ city.postal_code }} · {{ city.department_name }}</span>
                                </span>
                                <span class="zone-index__meta text-body-s">
                                    <span><i class="fa-solid fa-route sheet__icon" aria-hidden="true"></i>{{ distanceOf(city) }}</span>
                                    <span v-if="city.population"><i class="fa-solid fa-users sheet__icon" aria-hidden="true"></i>{{ t('zonePopulation', { count: formatNumber(city.population) }) }}</span>
                                </span>
                                <span class="zone-index__arrow" aria-hidden="true">→</span>
                            </NuxtLink>
                        </li>
                    </ol>
                    <div class="zone-explorer__map">
                        <CityMap :points="mapPoints" :focus="focusNames" :active="active" :label="t('cityMapLabel', { names: cities.map(c => c.name).join(', ') })" />
                    </div>
                </div>
            </section>

            <section v-reveal class="sheet__cta" aria-labelledby="zone-cta">
                <h2 id="zone-cta" class="text-display-l">{{ t('zoneCtaTitle') }}</h2>
                <p class="text-body-l">{{ t('zoneCtaText') }}</p>
                <div class="sheet__actions">
                    <HeroButton primary iconClass="fas fa-calendar-check" :label="t('cityBook')" :title="t('cityBookTitle')" href="/book/" />
                    <HeroButton v-if="site.email" iconClass="fas fa-envelope" :label="t('cityWrite')" :title="t('cityWriteTitle', { email: site.email })"
                        :href="`mailto:${site.email}`" />
                </div>
            </section>
        </article>
    </div>
</template>

<script setup lang="ts">
import '@/components/views/City/city.css'
import '@/components/views/City/city-sheet.css'
import './area.css'
import { computed, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import CityMap from '@/components/views/City/CityMap.vue'
import { withBase } from '@/utils/cityMap'
import CitySheetHero from '@/components/views/City/CitySheetHero.vue'
import { useLang } from '@/composables/useLang'
import { useSite } from '@/composables/useSite'
import { api } from '@/utils/api'
import { formatDuration, formatKm, formatNumber, inCity, joinNames } from '@/utils/cities/cityText'
import { workArea } from '@/utils/workArea'
import { applyLocalSeo } from '@/utils/citySeo'
import { breadcrumbSchema, localityOf, serviceSchema } from '@/utils/schema'

type ZoneCity = { name: string, slug: string, postal_code: string, department_code: string, department_name: string, population: number | null,
    companies_total: number | null, companies_capped: boolean, lat: number | null, lng: number | null, base_town: string,
    distance_km: number | null, drive_minutes: number | null }

const lang = useLang()
const t = lang.getTranslation
const site = useSite()

// The published cities, read on the server (in the HTML)
const { data } = await useAsyncData('zone-cities', () => api.get('/cities/published'))
const cities = computed<ZoneCity[]>(() => data.value?.cities ?? [])
const filter = ref('')
// The town lit up on the map, and the ones the map is centred on (those of the chosen department)
const active = ref('')
const focusNames = computed(() => filter.value ? cities.value.filter(city => city.department_code === filter.value).map(city => city.name) : [])

// The three trades (full icon classes: scripts/icons.mjs reads them here)
const TRADES = [
    { icon: 'fa-solid fa-code', title: 'fullstackDeveloper', text: 'zoneWebText' },
    { icon: 'fa-solid fa-film', title: 'videoEditor', text: 'zoneVideoText' },
    { icon: 'fa-solid fa-screwdriver-wrench', title: 'repairAndConsulting', text: 'zoneRepairText' },
]
// Every published town on the map, and the base town (town of the billing address, settings)
const mapPoints = computed(() => withBase(cities.value, data.value?.base))

// Base town: the one the distances were measured from, else the town of the billing address
const base = computed(() => cities.value.find(city => city.base_town)?.base_town || localityOf(site.invoiceAddress ?? '')?.locality || '')
// Region of the address and « everywhere in France » in the texts
const place = computed(() => workArea(site.area, lang.current.value))
const baseText = computed(() => lang.current.value === 'fr' ? inCity(base.value) : `in ${base.value}`)

// Departments from the base town: the nearest city of each by road first (the one of the base town at 0), the order of the
// admin when no distance is known
const groups = computed(() => {
    const list: { code: string, name: string, km: number }[] = []
    for (const city of cities.value) {
        const km = city.base_town && city.base_town === city.name ? 0 : city.distance_km ?? Infinity
        const group = list.find(group => group.code === city.department_code)
        if (group) group.km = Math.min(group.km, km)
        else list.push({ code: city.department_code, name: city.department_name, km })
    }
    return list.sort((a, b) => a.km === b.km ? 0 : a.km < b.km ? -1 : 1)
})
const kicker = computed(() => [site.name, base.value && t('zoneFactBase') + ' ' + base.value].filter(Boolean).join(' · '))

// Figures of the zone: towns, their inhabitants and companies, the farthest one by road
const facts = computed(() => {
    if (!cities.value.length) return []
    const sum = (pick: (city: ZoneCity) => number | null) => cities.value.reduce((total, city) => total + (pick(city) ?? 0), 0)
    const far = Math.max(...cities.value.map(city => city.distance_km ?? 0))
    const companies = sum(city => city.companies_total)
    return [
        { icon: 'fa-solid fa-city', label: t('zoneFactCities'), value: String(cities.value.length), note: t('zoneFactCitiesNote') },
        { icon: 'fa-solid fa-users', label: t('zoneFactPeople'), value: formatNumber(sum(city => city.population)), note: t('cityFactPopulationNote') },
        ...(companies ? [{ icon: 'fa-solid fa-building', label: t('cityFactCompanies'), value: `${cities.value.some(c => c.companies_capped) ? '+ ' : ''}${formatNumber(companies)}`, note: t('cityFactCompaniesNote') }] : []),
        ...(far ? [{ icon: 'fa-solid fa-route', label: t('zoneFactFar'), value: formatKm(far), note: t('zoneFactFarNote') }] : []),
    ]
})

const distanceOf = (city: ZoneCity) => city.base_town && city.base_town === city.name ? t('cityHere')
    : city.distance_km !== null && city.drive_minutes !== null
        ? t('zoneDistance', { km: formatKm(city.distance_km), time: formatDuration(city.drive_minutes) })
        : city.postal_code

// <head>: the service with every published city as its area served
const siteValues = site as unknown as Record<string, string>
applyLocalSeo(siteValues, {
    title: t('seoZoneTitle', { name: site.name, ...place.value }), description: t('seoZoneDescription', { name: site.name, ...place.value }),
    keywords: [...['création site internet', 'développeur web', 'montage vidéo', 'dépannage informatique'].map(trade => `${trade} ${place.value.region}`), ...groups.value.map(group => `création site internet ${group.name}`), ...cities.value.map(city => `création site internet ${city.name}`)].join(', '),
    path: '/zone-intervention', business: t('seoIndexDescription', { name: site.name }),
}, [
    serviceSchema(siteValues, {
        id: '/zone-intervention/#service', name: t('zoneBefore'), description: t('seoZoneDescription', { name: site.name, ...place.value }),
        places: cities.value.map(city => ({ name: city.name, department: city.department_name })),
    }),
    breadcrumbSchema(siteValues, [{ name: 'Accueil', path: '/' }, { name: "Zone d'intervention", path: '/zone-intervention' }]),
])
</script>
