<template>
    <!-- Hours tab of the admin tool Availability: weekly schedule and timezone (a click on a value changes it) -->
    <div class="availability-panel modal-scroll">
        <GoogleReminder :result="google" />
        <EditableTable :items="formattedItems" :columns="columns" :show-actions="false" :item-key="'_rowId'"
            :empty-message="t('calendarNoSchedule')" @update="handleUpdate" />
    </div>
</template>

<script setup lang="ts">
import { useLang } from '@/composables/useLang'
import { computed, ref } from 'vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { getGMTOffset } from '@/composables/useCalendar'
import timezones from '@/utils/timezones'
import GoogleReminder from './GoogleReminder.vue'
import { showFailure, showSuccess } from '@/utils/dialog'

const props = defineProps<{ settings: Record<string, any> | null, save: (id: string, changes: Record<string, unknown>) => Promise<Record<string, any>> }>()
const lang = useLang()
const { getTranslation: t } = lang

// What the last change did on the Google listing (GoogleReminder)
const google = ref('')

// The week from Monday to Sunday, each day with its number in the saved schedule (0: Sunday)
const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day, i) => ({ day, index: (i + 1) % 7 }))

// Translated name of the timezone and its GMT offset (plugins/translations/pages/admin/timezones*.js)
const formatTimezoneLabel = (tz: string) => `${lang.getTranslation(tz)} (${getGMTOffset(tz)})`

// Rows of the table: a title row, the timezone, a title row, then each day
const formattedItems = computed(() => {
    const current = props.settings
    if (!current) return []
    const rows: Record<string, any>[] = [{ _rowId: 'section_timezone', _section: lang.getTranslation('timezone') }, {
        _rowId: 'timezone', id: current.id, field: lang.getTranslation('timezone'),
        value: current.timezone, displayValue: formatTimezoneLabel(current.timezone),
        status: '-', start: '-', end: '-', _type: 'timezone'
    }, { _rowId: 'section_days', _section: lang.getTranslation('calendarWorkingDays') }]

    daysOfWeek.forEach(({ day, index }) => {
        const sched = current.schedule?.[String(index)]
        rows.push({
            _rowId: `day_${index}`,
            id: current.id,
            field: lang.getTranslation(day),
            value: '-',
            status: sched ? 'yes' : 'no',
            start: sched?.start || '09:00',
            end: sched?.end || '18:00',
            _type: 'day',
            _dayIndex: index
        })
    })
    return rows
})

// Table column definitions with dynamic enable/disable and formatting
const columns = computed(() => [
    { key: 'field', label: lang.getTranslation('field'), disabled: true, formatter: (item: Record<string, any>) => item.field },
    {
        key: 'value', label: lang.getTranslation('value'), type: 'select', mobile: 'plain',
        disabled: (item: Record<string, any>) => item._type !== 'timezone',
        options: timezones.map(tz => ({ value: tz, label: formatTimezoneLabel(tz) })),
        editValue: (item: Record<string, any>) => item.value,
        formatter: (item: Record<string, any>) => item._type === 'timezone' ? item.displayValue : item.value
    },
    {
        key: 'status', label: lang.getTranslation('status'), type: 'select', mobile: 'tag',
        disabled: (item: Record<string, any>) => item._type !== 'day',
        options: [{ value: 'yes', label: lang.getTranslation('yes') }, { value: 'no', label: lang.getTranslation('no') }],
        editValue: (item: Record<string, any>) => item.status,
        formatter: (item: Record<string, any>) => item._type === 'day' ? (lang.getTranslation(item.status === 'yes' ? 'yes' : 'no')) : item.status
    },
    {
        key: 'start', label: lang.getTranslation('start'), inputType: 'time', mobile: 'tag',
        disabled: (item: Record<string, any>) => item._type !== 'day' || item.status === 'no',
        editValue: (item: Record<string, any>) => item.start,
        formatter: (item: Record<string, any>) => item._type === 'day' && item.status === 'yes' ? item.start : '-'
    },
    {
        key: 'end', label: lang.getTranslation('end'), inputType: 'time', mobile: 'tag',
        disabled: (item: Record<string, any>) => item._type !== 'day' || item.status === 'no',
        editValue: (item: Record<string, any>) => item.end,
        formatter: (item: Record<string, any>) => item._type === 'day' && item.status === 'yes' ? item.end : '-'
    }
])

// Handles updates from the table: timezone or day fields
const handleUpdate = async ({ item, field, value }: { item: Record<string, any>, field: string, value: any }) => {
    if (!item?.id) return console.error('No item ID')
    const payload: { timezone?: string, schedule?: Record<string, { start: string, end: string }> } = {}

    if (item._type === 'timezone' && field === 'value') payload.timezone = value
    else if (item._type === 'day' && item._dayIndex !== undefined) {
        const dayStr = String(item._dayIndex)
        const schedule: Record<string, { start: string, end: string }> = { ...props.settings?.schedule }
        payload.schedule = schedule

        if (field === 'status') {
            value === 'yes' ? schedule[dayStr] = { start: item.start || '09:00', end: item.end || '18:00' } : delete schedule[dayStr]
        } else if (field === 'start' || field === 'end') {
            if (item.status === 'yes') schedule[dayStr] = { ...schedule[dayStr]!, [field]: value }
            else return console.warn(`Attempted to update ${field} on inactive day ${dayStr}`)
        }
    }

    try {
        const res = await props.save(item.id, payload)
        google.value = res.google
        await showSuccess(lang.getTranslation(res.google === 'synced' ? 'closingsGoogleSynced' : 'saveSuccess'))
    } catch {
        await showFailure(lang.getTranslation('saveFailed'))
    }
}
</script>
