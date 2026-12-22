<!-- Admin tool Reviews: the section of the home page on or off and its Google listing, then the reviews added by hand.
     One tab at a time, so each part keeps the whole height of the modal. -->
<template>
    <TableModal :show="show" :title="t('reviewsAdminTitle')" max-width="1200px" min-width="min(1200px, 72vw)" @close="emit('close')">
        <TabBar v-model="current" name="reviews" :label="t('reviewsAdminTitle')" :tabs="TABS" />

        <ReviewsDisplayPanel v-if="current === 'display'" id="reviews-panel-display" role="tabpanel" aria-labelledby="reviews-tab-display" />
        <ReviewsListPanel v-else id="reviews-panel-list" role="tabpanel" aria-labelledby="reviews-tab-list" />
    </TableModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import TabBar from '@/components/ui/Nav/TabBar.vue'
import { useLang } from '@/composables/useLang'
import { useModalData } from '@/composables/useLiveData'
import { useReviewsAdmin } from '@/composables/useReviewsAdmin'
import ReviewsDisplayPanel from './ReviewsDisplayPanel.vue'
import ReviewsListPanel from './ReviewsListPanel.vue'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close'])
const { getTranslation: t } = useLang()
const { load } = useReviewsAdmin()

const TABS = [
    { id: 'display', key: 'reviewsTabDisplay' },
    { id: 'list', key: 'reviewsTabList' },
]
const current = ref('display')

useModalData(() => props.show, load, ['dc_reviews'])
</script>
