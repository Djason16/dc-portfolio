<template>
    <!-- Closings tab of the admin tool Availability (holidays...): a short form on top adds one; the table below changes (click a date) or deletes them -->
    <div class="availability-panel modal-scroll">
        <p class="eyebrow">{{ t('unavailabilityAddTitle') }}</p>
        <form class="availability-form" @submit.prevent="add">
            <div class="form-group">
                <label for="period-start">{{ t('startDate') }}</label>
                <input id="period-start" v-model="form.startDate" type="date" required @change="followStart" />
            </div>
            <div class="form-group">
                <label for="period-end">{{ t('endDate') }}</label>
                <input id="period-end" v-model="form.endDate" type="date" required :min="form.startDate" />
            </div>
            <div class="availability-form__end">
                <HeroButton type="submit" primary iconClass="fas fa-plus" :label="t('unavailabilityAdd')" :disabled="saving" />
                <p class="availability-panel__hint text-body-s">{{ t('unavailabilityHint') }}</p>
            </div>
        </form>

        <GoogleReminder :result="google" />

        <p class="eyebrow">{{ t('unavailabilityListTitle') }} · {{ periods.length }}</p>
        <EditableTable :items="ordered" :columns="columns" :actions-label="t('actions')" :delete-label="t('delete')"
            :empty-message="t('noUnavailabilityPeriods')" @update="handleUpdate" @delete="remove" />
    </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { useLang } from '@/composables/useLang'
import GoogleReminder from './GoogleReminder.vue'
import type { useUnavailability } from '@/composables/useUnavailability'
import { todayIso } from '@/utils/display'
import { formatDate } from '@/utils/formatDate'
import { showConfirm, showFailure, showResult, showSuccess } from '@/utils/dialog'

const props = defineProps<{ periods: Record<string, any>[], api: ReturnType<typeof useUnavailability> }>()

const lang = useLang()
const { getTranslation: t } = lang
const { addPeriod, updatePeriod, removePeriod } = props.api

const form = reactive({ startDate: '', endDate: '' })
const saving = ref(false)
// What the last change did on the Google listing (GoogleReminder)
const google = ref('')
const formatDay = (day: string) => day ? formatDate(day, lang.current.value) : '-'

// The next closing first, the past ones at the end (the most recent first, as the list comes)
const ordered = computed(() => {
    const today = todayIso(), coming = props.periods.filter(p => p.endDate >= today)
    return [...coming.reverse(), ...props.periods.filter(p => p.endDate < today)]
})

const columns = computed(() => ['startDate', 'endDate'].map(key => ({
    key,
    label: t(key),
    inputType: 'date',
    formatter: (period: Record<string, any>) => formatDay(period[key]),
    editValue: (period: Record<string, any>) => period[key],
    // On a phone the start date keeps its name, as the end date under it
    ...(key === 'startDate' ? { mobile: 'labeled' } : {}),
})))

// The end date is never before the start date: it follows it (a single day needs one date only)
const followStart = () => {
    if (!form.endDate || form.endDate < form.startDate) form.endDate = form.startDate
}

const add = async () => {
    saving.value = true
    const res = await addPeriod({ ...form })
    saving.value = false
    if (!res.success) return showFailure(t(res.error ?? '') || t('saveFailed'))
    Object.assign(form, { startDate: '', endDate: '' })
    google.value = res.google
    showSuccess(t(res.google === 'synced' ? 'closingsGoogleSynced' : 'unavailabilityAdded'))
}

const handleUpdate = async ({ item, field, value }: { item: Record<string, any>, field: string, value: any }) => {
    if (value === item[field]) return
    const changes = { startDate: item.startDate, endDate: item.endDate, [field]: value }
    if (!value) return showFailure(t('unavailabilityDatesInvalid'))
    if (changes.endDate < changes.startDate) return showFailure(t('unavailabilityEndBeforeStart'))
    const res = await updatePeriod(item.id, changes)
    if (res.success) google.value = res.google
    await showResult(res, t(res.google === 'synced' ? 'closingsGoogleSynced' : 'saveSuccess'), t('saveFailed'))
}

const remove = async (item: Record<string, any>) => {
    const message = t('unavailabilityDeleteConfirm', { start: formatDay(item.startDate), end: formatDay(item.endDate) })
    if (!(await showConfirm(message, { okLabel: t('dialogDelete') }))) return
    const res = await removePeriod(item.id)
    if (res.success) google.value = res.google
    await showResult(res, t(res.google === 'synced' ? 'closingsGoogleSynced' : 'deleteSuccess'), t('deleteFailed'))
}
</script>
