<!-- City page: the trip from the base town to this one, drawn as a line (distance and time by road, as in the text of the part).
     Nothing on the page of the base town or without a distance. Look: city-extras.css -->
<template>
    <div v-if="!isBase(city) && city.base_town && city.distance_km !== null && city.drive_minutes !== null" v-reveal="'trip'" class="city-trip">
        <span class="city-trip__town">
            <span class="city-trip__dot city-trip__dot--base" aria-hidden="true"></span>
            <span class="text-display-xs">{{ city.base_town }}</span>
        </span>
        <span class="city-trip__road">
            <span class="city-trip__line" aria-hidden="true"></span>
            <span class="city-trip__time text-label">
                <span><i class="fa-solid fa-route sheet__icon" aria-hidden="true"></i>{{ formatKm(city.distance_km) }}</span>
                <span><i class="fa-solid fa-clock sheet__icon" aria-hidden="true"></i>{{ formatDuration(city.drive_minutes) }}</span>
            </span>
        </span>
        <span class="city-trip__town city-trip__town--end">
            <span class="city-trip__dot" aria-hidden="true"></span>
            <span class="text-display-xs">{{ city.name }}</span>
        </span>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { formatDuration, formatKm, isBase } from '@/utils/cities/cityText'
import type { City } from '@/utils/cities/cityTypes'

defineProps({ city: { type: Object as PropType<City>, required: true } })
</script>
