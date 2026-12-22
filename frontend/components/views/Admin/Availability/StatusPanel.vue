<template>
    <!-- Status tab of the admin tool Availability: what the site shows now and why, then a status forced until the end of a day -->
    <div class="availability-panel modal-scroll">
        <div class="status-now" :class="`is-${state.status}`" role="status">
            <p class="eyebrow">{{ t('statusNowTitle') }}</p>
            <p class="status-now__value">{{ t(state.status) }}</p>
            <p class="availability-panel__hint text-body-s">{{ reason }}</p>
        </div>

        <p class="eyebrow">{{ t('statusForceTitle') }}</p>
        <form class="availability-form" @submit.prevent="save(true)">
            <div class="form-group">
                <label for="override-status">{{ t('status') }}</label>
                <select id="override-status" v-model="form.status">
                    <option v-for="status in STATUSES" :key="status" :value="status">{{ t(status) }}</option>
                </select>
            </div>
            <div class="form-group">
                <label for="override-until">{{ t('statusUntil') }}</label>
                <input id="override-until" v-model="form.untilDate" type="date" required :min="today" />
            </div>
            <div class="availability-form__end">
                <HeroButton type="submit" primary iconClass="fas fa-check" :label="t('statusApply')" :disabled="saving" />
                <HeroButton v-if="override.enabled" type="button" iconClass="fas fa-rotate-left" :label="t('statusAutomatic')" :disabled="saving"
                    @click="save(false)" />
                <p class="availability-panel__hint text-body-s">{{ t('statusHint') }}</p>
            </div>
        </form>
    </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import { useLang } from '@/composables/useLang'
import type { useUnavailability } from '@/composables/useUnavailability'
import { availabilityState, dayText } from '@/utils/availability'
import { dayKeyOf } from '@/utils/booking'
import { showFailure, showSuccess } from '@/utils/dialog'

const props = defineProps<{ periods: Record<string, any>[], override: Record<string, any>, settings: Record<string, any> | null, api: ReturnType<typeof useUnavailability> }>()
const lang = useLang()
const { getTranslation: t } = lang

const STATUSES = ['available', 'busy', 'unavailable']
const today = computed(() => dayKeyOf(Date.now(), props.settings?.timezone || 'Europe/Paris'))
const form = reactive({ status: 'busy', untilDate: today.value })
const saving = ref(false)

// The status in use is put back in the form
watch(() => props.override, override => {
    if (override.enabled) Object.assign(form, { status: override.status, untilDate: override.untilDate || today.value })
}, { immediate: true })

// What the visitors see, with the same rule as the home page
const state = computed(() => availabilityState(props.periods, props.override, props.settings ?? {}))
const reason = computed(() => {
    const day = (value: string) => dayText(value, lang.current.value)
    if (state.value.source === 'closing')
        return t('statusFromClosing', { day: day(props.periods.find(p => p.startDate <= today.value && p.endDate >= today.value)!.endDate) })
    if (state.value.source === 'override')
        return props.override.untilDate ? t('statusFromOverride', { day: day(props.override.untilDate) }) : t('statusFromOverrideEndless')
    return t('statusFromSchedule')
})

// Forces the status of the form, or goes back to the hours
const save = async (enabled: boolean) => {
    saving.value = true
    const res = await props.api.toggleOverride(enabled, form.status, enabled ? form.untilDate : null)
    saving.value = false
    if (!res.success) return showFailure(t(res.error ?? '') || t('saveFailed'))
    showSuccess(t('saveSuccess'))
}
</script>

<style scoped>
/* What the site shows now: the color of the status on the left */
.status-now {
    --status-color: var(--accent);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 1.25rem 1.5rem;
    border-left: 2px solid var(--status-color);
    background: var(--panel);
}

.status-now.is-busy {
    --status-color: #e5b94c;
}

.status-now.is-unavailable {
    --status-color: #e74c3c;
}

.status-now__value {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1.2;
}
</style>
