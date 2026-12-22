<!-- Admin tool Bookings: the appointments booked on the page /book (cancel one), the kinds of appointment offered, the rules of the page.
     One tab at a time, so each part keeps the whole height of the modal. -->
<template>
    <TableModal :show="show" :title="t('bookingsAdminTitle')" max-width="1200px" min-width="min(1100px, 80vw)" @close="emit('close')">
        <TabBar v-model="current" name="booking" :label="t('bookingsAdminTitle')" :tabs="TABS" />

        <BookingListPanel v-if="current === 'list'" id="booking-panel-list" role="tabpanel" aria-labelledby="booking-tab-list" />
        <BookingKindsPanel v-else-if="current === 'kinds'" id="booking-panel-kinds" role="tabpanel" aria-labelledby="booking-tab-kinds" />
        <BookingRulesPanel v-else id="booking-panel-rules" role="tabpanel" aria-labelledby="booking-tab-rules" />

        <!-- The personal room /room/: a video call without booking (visitors knock, admin > My video room) -->
        <template #actions>
            <!-- An appointment taken by phone: the booking page, in a new tab -->
            <HeroButton v-if="current === 'list'" primary iconClass="fas fa-plus" :href="withTrailingSlash('/book')" target="_blank" rel="noopener"
                :label="t('bookingAdd')" :title="t('bookingAddTitle')" />
            <HeroButton iconClass="fas fa-video" :href="withTrailingSlash('/room')" :label="t('adminLounge')" />
        </template>
    </TableModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import TabBar from '@/components/ui/Nav/TabBar.vue'
import { withTrailingSlash } from '@/utils/pathHelpers'
import { useLang } from '@/composables/useLang'
import { useModalData } from '@/composables/useLiveData'
import { useBookingAdmin } from '@/composables/useBookingAdmin'
import BookingKindsPanel from './BookingKindsPanel.vue'
import BookingListPanel from './BookingListPanel.vue'
import BookingRulesPanel from './BookingRulesPanel.vue'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close'])
const { getTranslation: t } = useLang()
const { fetchBookings, fetchKinds, fetchRules } = useBookingAdmin()

const TABS = [
    { id: 'list', key: 'bookingsTabList' },
    { id: 'kinds', key: 'bookingsTabKinds' },
    { id: 'rules', key: 'bookingsTabRules' },
]
const current = ref('list')

// Loaded when it opens, and again while open when it changes elsewhere (a new booking, another tab)
useModalData(() => props.show, () => Promise.all([fetchBookings(), fetchKinds(), fetchRules()]), ['dc_bookings', 'dc_booking_types', 'dc_booking_settings'])
</script>
