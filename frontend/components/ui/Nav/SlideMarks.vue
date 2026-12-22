<template>
    <!-- Phone: one mark per card of a sliding line (useSlideLine), the one on screen lit -->
    <div v-if="count > 1" class="slide-marks" aria-hidden="true">
        <span v-for="n in count" :key="n" :class="{ 'is-current': n - 1 === current }" />
    </div>
</template>

<script setup lang="ts">
defineProps<{ count: number, current: number }>()
</script>
