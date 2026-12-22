<!-- City page: its biggest sectors as bars (companies of the Annuaire des entreprises, real figures of the town). Each bar draws
     from the left when the part comes on screen; every figure is in the HTML. Look: city-extras.css -->
<template>
    <dl v-if="sectors.length > 1" class="city-bars" :aria-label="label">
        <div v-for="(sector, i) in sectors" :key="sector.section" v-reveal="'bar'" class="city-bars__row"
            :style="{ '--part': sector.count / max, '--reveal-delay': `calc(var(--reveal-stagger) * ${i})` }">
            <dt class="city-bars__name text-label"><i :class="[sectorIcon(sector.section), 'sheet__icon']" aria-hidden="true"></i>{{ sectorShortTitle(sector.section) }}</dt>
            <dd class="city-bars__track" aria-hidden="true"><span class="city-bars__fill"></span></dd>
            <dd class="city-bars__count text-display-xs"><CityCounter :value="formatNumber(sector.count)" /></dd>
        </div>
    </dl>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { computed } from 'vue'
import CityCounter from './CityCounter.vue'
import { sectorIcon, sectorShortTitle, topSectors } from '@/utils/cities/citySectors'
import { formatNumber } from '@/utils/cities/cityText'
import type { City } from '@/utils/cities/cityTypes'

const props = defineProps({
    city: { type: Object as PropType<City>, required: true },
    label: { type: String, required: true },
})

const sectors = computed(() => topSectors(props.city, 5))
const max = computed(() => Math.max(1, ...sectors.value.map(sector => sector.count)))
</script>
