<!-- Admin tool Availability, everything that says when the owner is free: the hours of the week, the closings, the status of the moment,
     the agenda sent to the clients. One tab at a time, so each part keeps the whole height of the modal. -->
<template>
    <TableModal :show="show" :title="t('availabilityAdminTitle')" max-width="1200px" min-width="min(1100px, 80vw)" @close="emit('close')">
        <TabBar v-model="current" name="availability" :label="t('availabilityAdminTitle')" :tabs="TABS" />

        <SchedulePanel v-if="current === 'schedule'" v-bind="panel('schedule')" :settings="settings" :save="updateSettings" />
        <ClosingsPanel v-else-if="current === 'closings'" v-bind="panel('closings')" :periods="periods" :api="unavailability" />
        <StatusPanel v-else-if="current === 'status'" v-bind="panel('status')" :periods="periods" :override="override" :settings="settings"
            :api="unavailability" />
        <AgendaPanel v-else v-bind="panel('agenda')" />
    </TableModal>
</template>

<script setup lang="ts">
import '@/assets/css/components/availability-admin.css'
import { ref } from 'vue'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import TabBar from '@/components/ui/Nav/TabBar.vue'
import { useCalendar } from '@/composables/useCalendar'
import { useLang } from '@/composables/useLang'
import { useModalData } from '@/composables/useLiveData'
import { useUnavailability } from '@/composables/useUnavailability'
import AgendaPanel from './AgendaPanel.vue'
import ClosingsPanel from './ClosingsPanel.vue'
import SchedulePanel from './SchedulePanel.vue'
import StatusPanel from './StatusPanel.vue'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close'])
const { getTranslation: t } = useLang()
const { settings, fetchSettings, updateSettings } = useCalendar()
const unavailability = useUnavailability()
const { periods, override, fetchAll } = unavailability

const TABS = [
    { id: 'schedule', key: 'availabilityTabSchedule' },
    { id: 'closings', key: 'availabilityTabClosings' },
    { id: 'status', key: 'availabilityTabStatus' },
    { id: 'agenda', key: 'availabilityTabAgenda' },
]
const current = ref('schedule')
const panel = (id: string) => ({ id: `availability-panel-${id}`, role: 'tabpanel', 'aria-labelledby': `availability-tab-${id}` })

// Loaded when it opens, and again while open when it changes elsewhere (another tab)
useModalData(() => props.show, () => Promise.all([fetchSettings(), fetchAll()]), ['dc_calendar_settings', 'dc_unavailability', 'dc_availability_override'])
</script>
