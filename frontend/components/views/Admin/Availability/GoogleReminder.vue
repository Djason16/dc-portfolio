<template>
    <!-- After a change that Google did not get by itself (listing not linked, or copy refused): a reminder to make it there too -->
    <div class="availability-form__end availability-reminder" role="status">
        <template v-if="result === 'off' || result === 'failed'">
            <HeroButton :href="GOOGLE_LISTING_URL" iconClass="fas fa-external-link-alt" :label="t('closingsGoogleOpen')" target="_blank" rel="noopener" />
            <p class="availability-panel__hint text-body-s">{{ t(result === 'failed' ? 'closingsGoogleFailed' : 'closingsGoogleReminder') }}</p>
        </template>
    </div>
</template>

<script setup lang="ts">
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useLang } from '@/composables/useLang'

const GOOGLE_LISTING_URL = 'https://business.google.com/locations'

// What the last change did on the Google listing: '' (no change yet), 'synced', 'failed' or 'off' (not linked)
defineProps<{ result: string }>()
const { getTranslation: t } = useLang()
</script>
