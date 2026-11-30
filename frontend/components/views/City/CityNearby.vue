<!-- City page: the towns around, like the list of the zone page (zone-index, area.css), beside the map: the town under the mouse
     or the focus lights up on it -->
<template>
    <div class="zone-explorer__grid city-nearby">
        <ol class="zone-index" @mouseleave="active = ''">
            <li v-for="(link, i) in links" :key="link.label" v-reveal class="zone-index__item" :style="{ '--reveal-delay': `calc(var(--reveal-stagger) * ${i})` }">
                <NuxtLink :to="link.to" :title="link.title" class="zone-index__link city-nearby__link"
                    @mouseenter="active = link.label" @focus="active = link.label" @blur="active = ''">
                    <span class="zone-index__number eyebrow" aria-hidden="true">{{ padIndex(i) }}</span>
                    <span class="zone-index__name"><span class="text-display-s">{{ link.label }}</span></span>
                    <span class="zone-index__meta text-body-s"><span><i class="fa-solid fa-location-dot sheet__icon" aria-hidden="true"></i>{{ link.meta }}</span></span>
                    <span class="zone-index__arrow" aria-hidden="true">→</span>
                </NuxtLink>
            </li>
            <li v-reveal class="zone-index__item">
                <NuxtLink to="/zone-intervention/" :title="t('cityAllTowns')" class="zone-index__link city-nearby__link">
                    <span class="zone-index__number eyebrow" aria-hidden="true"><i class="fa-solid fa-map-location-dot" aria-hidden="true"></i></span>
                    <span class="zone-index__name city-nearby__all"><span class="text-display-s">{{ t('cityAllTowns') }}</span></span>
                    <span class="zone-index__arrow city-nearby__end" aria-hidden="true">→</span>
                </NuxtLink>
            </li>
        </ol>
        <div class="zone-explorer__map"><slot name="map" :active="active" /></div>
    </div>
</template>

<script setup lang="ts">
import '@/components/views/Area/area.css'
import type { PropType } from 'vue'
import { ref } from 'vue'
import { useLang } from '@/composables/useLang'
import { padIndex } from '@/utils/display'
import type { CityLink } from '@/utils/cities/cityTypes'

defineProps({ links: { type: Array as PropType<CityLink[]>, required: true } })

const { getTranslation: t } = useLang()
const active = ref('')
</script>
