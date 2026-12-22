<template>
    <!-- CV in PDF (admin > My info): sent as soon as it is picked, it replaces the previous one; always served at /cv -->
    <div class="settings-cv is-wide">
        <span class="settings-cv__icon" aria-hidden="true"><i class="fas fa-file-pdf"></i></span>
        <div class="settings-cv__body">
            <label for="setting-cv" class="text-label">{{ t('settingCv') }}</label>
            <p class="settings-cv__hint text-body-s">{{ t('settingCvHint', { url: cvUrl }) }}</p>
            <p v-if="!siteSettings.values.cvFile" class="settings-cv__hint text-body-s">{{ t('settingCvNone') }}</p>
            <input id="setting-cv" type="file" accept="application/pdf,.pdf" :disabled="loading" @change="pick" />
            <div v-if="siteSettings.values.cvFile" class="settings-cv__actions">
                <HeroButton href="/cv" iconClass="fas fa-external-link-alt" :label="t('settingCvSee')" target="_blank" rel="noopener" />
                <HeroButton type="button" iconClass="fas fa-trash-alt" :label="t('settingCvRemove')" :disabled="loading" @click="save(null)" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useLang } from '@/composables/useLang'
import { useSiteSettingsStore } from '@/stores/siteSettings'

// ok: saved; invalid: refused before sending (not a PDF, or too heavy)
const emit = defineEmits<{ result: [ok: boolean, invalid?: boolean] }>()

const { getTranslation: t } = useLang()
const siteSettings = useSiteSettingsStore()
const loading = ref(false)
// The one address to share (LinkedIn, Linktree...): always the last CV sent
const cvUrl = computed(() => `${useRuntimeConfig().public.frontendDomain.replace(/\/$/, '')}/cv`)

// 5 MB at most, like the server (server/helpers/UploadHelper.ts)
const MAX_BYTES = 5 * 1024 * 1024

const save = async (file: File | null) => {
    loading.value = true
    const res = await siteSettings.saveCv(file)
    loading.value = false
    emit('result', !!res.success)
}

const pick = (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!/\.pdf$/i.test(file.name) || file.size > MAX_BYTES) return emit('result', false, true)
    void save(file)
}
</script>

<style scoped>
/* CV: a PDF icon, its name, the hints, the file field, then "See" and "Remove" side by side */
.settings-cv {
    display: flex;
    align-items: flex-start;
    gap: 1.5rem;
    padding-bottom: var(--modal-gap);
    border-bottom: 1px solid var(--line);
}

.settings-cv__icon {
    flex-shrink: 0;
    display: grid;
    place-items: center;
    width: 4.5rem;
    aspect-ratio: 4 / 5;
    font-size: 1.75rem;
    color: var(--mint);
    background: var(--ink-700);
}

.settings-cv__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    min-width: 0;
}

.settings-cv__hint {
    margin: 0;
    color: var(--fg-muted);
    overflow-wrap: anywhere;
}

.settings-cv__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
}
</style>
