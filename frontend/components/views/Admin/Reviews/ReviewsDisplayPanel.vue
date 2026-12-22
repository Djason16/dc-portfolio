<template>
    <!-- The section shown or not, the lowest mark of the Google reviews, and the listing they come from (found by its name) -->
    <div class="reviews-display modal-scroll">
        <EditableTable :items="items" :columns="columns" :show-actions="false" :item-key="'key'" :empty-message="t('loading')" @update="update" />

        <form v-if="loaded && state.google.key" class="reviews-search" @submit.prevent="search">
            <div class="form-group">
                <label for="reviews-search">{{ t('reviewsSearch') }}</label>
                <input id="reviews-search" v-model.trim="query" type="text" maxlength="120" required :placeholder="t('reviewsSearchExample')" />
            </div>
            <HeroButton type="submit" iconClass="fas fa-search" :label="t('reviewsSearchButton')" :disabled="busy" />
        </form>
        <ul v-if="places.length" class="reviews-places">
            <li v-for="place in places" :key="place.id" class="reviews-place">
                <span class="reviews-place__name text-body">{{ place.name }}
                    <small class="text-body-s">{{ [place.address, place.total ? t('reviewsPlaceMark', { rating: place.rating, count: place.total }) : t('reviewsPlaceNone')].filter(Boolean).join(' · ') }}</small></span>
                <HeroButton iconClass="fas fa-check" :label="t(place.id === state.settings.placeId ? 'reviewsChosen' : 'reviewsChoose')" :title="`${t('reviewsChoose')} : ${place.name}`"
                    :disabled="busy || place.id === state.settings.placeId" @click="choose(place)" />
            </li>
        </ul>
        <p class="reviews-display__hint text-body-s" role="status">{{ hint }}</p>
        <HeroButton v-if="state.settings.placeId" class="reviews-display__remove" iconClass="fas fa-link-slash" :label="t('reviewsRemovePlace')" :disabled="busy" @click="remove" />
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { useLang } from '@/composables/useLang'
import { useReviewsAdmin } from '@/composables/useReviewsAdmin'
import { api, type ApiResult } from '@/utils/api'
import { showConfirm, showFailure, showSuccess } from '@/utils/dialog'

type PlaceFound = { id: string, name: string, address: string, rating: number, total: number }

const { getTranslation: t } = useLang()
const { state, loaded, saveSettings } = useReviewsAdmin()
const busy = ref(false)
const query = ref('')
const searched = ref(false)
const places = ref<PlaceFound[]>([])

const items = computed(() => !loaded.value ? [] : [
    { key: 'shown', label: t('reviewsShown'), hint: t('reviewsShownHint'), value: state.value.settings.shown },
    { key: 'minRating', label: t('reviewsMinRating'), hint: t('reviewsMinRatingHint'), value: state.value.settings.minRating },
    { key: 'place', label: t('reviewsPlace'), readonly: true, value: state.value.settings.placeName || t('reviewsNoPlace') },
])
const marks = computed(() => [1, 2, 3, 4, 5].map(value => ({ value, label: t(value === 1 ? 'reviewsEveryMark' : value === 5 ? 'reviewsMarkFive' : 'reviewsMarkFrom', { count: value }) })))
const yesNo = computed(() => [{ value: true, label: t('yes') }, { value: false, label: t('no') }])

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c] ?? c)
const optionsOf = (item: Record<string, any>) => item.key === 'shown' ? yesNo.value : marks.value

// The clear name (its explanation under it), then the value (click to change it)
const columns = computed(() => [
    {
        key: 'field', label: t('field'), disabled: true, processHtml: true,
        formatter: (item: Record<string, any>) => `${escapeHtml(item.label)}${item.hint ? `<small class="cell-hint text-body-s">${escapeHtml(item.hint)}</small>` : ''}`,
        tooltip: (item: Record<string, any>) => item.label,
    },
    {
        key: 'value', label: t('value'), mobile: 'plain', disabled: (item: Record<string, any>) => Boolean(item.readonly),
        inputType: () => 'select', options: optionsOf, editValue: (item: Record<string, any>) => item.value,
        formatter: (item: Record<string, any>) => item.readonly ? item.value : optionsOf(item).find(option => option.value === item.value)?.label,
    },
])

// What Google gives, or what is missing
const hint = computed(() => {
    const { key, error, found, total } = state.value.google
    if (!loaded.value) return ''
    if (!key) return t('reviewsNoKey')
    if (searched.value && !places.value.length) return t('reviewsNothingFound')
    if (!state.value.settings.placeId) return t('reviewsSearchHint')
    if (error) return t('reviewsGoogleRefused', { reason: error })
    return found ? t('reviewsGoogleFound', { count: found, total }) : t('reviewsGoogleNone')
})

const run = async (request: Promise<ApiResult>, success = '') => {
    busy.value = true
    const res = await request
    busy.value = false
    if (!res.success) showFailure(t(res.error ?? '', { reason: res.reason ?? '' }) || t('saveFailed'))
    else if (success) showSuccess(success)
    return res
}

const update = ({ item, value }: { item: Record<string, any>, value: any }) => value !== item.value
    && run(saveSettings({ [item.key]: value }), t(item.key !== 'shown' ? 'saveSuccess' : value ? 'reviewsNowShown' : 'reviewsNowHidden'))

const search = async () => {
    const res = await run(api.post('/reviews/search', { query: query.value }))
    places.value = res.success ? res.places : []
    searched.value = Boolean(res.success)
}
const choose = async ({ id, name }: PlaceFound) => {
    const res = await run(saveSettings({ placeId: id, placeName: name }), t('reviewsPlaceSaved', { name }))
    if (res.success) places.value = [], searched.value = false
}
const remove = async () => {
    if (await showConfirm(t('reviewsRemovePlaceConfirm'), { okLabel: t('reviewsRemovePlace') })) run(saveSettings({ placeId: '' }), t('saveSuccess'))
}
</script>

<style scoped>
/* The whole panel scrolls inside the modal: its tabs and its button « Close » stay in place */
.reviews-display {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: var(--modal-gap);
}

.reviews-display > * {
    flex-shrink: 0;
}

/* Tablet upright and phone: one scroll only, the one of the modal (TableModal) */
@media (max-width: 768px) {
    .reviews-display {
        flex: none;
    }
}

/* The name on the left, its button on the same line */
.reviews-search {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 1rem;
}

.reviews-search .form-group {
    flex: 1 1 16rem;
    margin: 0;
}

.reviews-places {
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--line);
    list-style: none;
}

.reviews-place {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1.5rem;
    padding: 0.9rem 0;
    border-bottom: 1px solid var(--line);
}

.reviews-place__name {
    flex: 1 1 14rem;
}

.reviews-place__name small {
    display: block;
    color: var(--fg-muted);
}

.reviews-display__hint {
    max-width: 75ch;
    margin: 0;
    color: var(--fg-muted);
    overflow-wrap: anywhere;
}

.reviews-display__remove {
    align-self: flex-start;
}
</style>
