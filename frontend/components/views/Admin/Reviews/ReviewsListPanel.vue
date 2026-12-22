<template>
    <!-- The reviews added by hand: a short form adds one, the table below changes (click a cell), hides or deletes them -->
    <div class="reviews-own modal-scroll">
        <section class="review-add">
            <p class="eyebrow">{{ t('reviewAddTitle') }}</p>
            <form class="review-add__form" @submit.prevent="add">
                <div class="form-group">
                    <label for="review-author">{{ t('reviewAuthor') }}</label>
                    <input id="review-author" v-model="form.author" type="text" required maxlength="120" />
                </div>
                <div class="form-group">
                    <label for="review-role">{{ t('reviewRole') }}</label>
                    <input id="review-role" v-model="form.role" type="text" maxlength="160" />
                </div>
                <div class="form-group">
                    <label for="review-rating">{{ t('reviewRating') }}</label>
                    <select id="review-rating" v-model="form.rating">
                        <option v-for="mark in marks" :key="mark.value" :value="mark.value">{{ mark.label }}</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="review-date">{{ t('reviewDate') }}</label>
                    <input id="review-date" v-model="form.review_date" type="date" required :max="todayIso()" />
                </div>
                <div class="form-group">
                    <label for="review-fr">{{ t('reviewTextFr') }}</label>
                    <textarea id="review-fr" v-model="form.text_fr" rows="3" required maxlength="2000" />
                </div>
                <!-- Filled from the French a moment after typing (MyMemory), still editable -->
                <div class="form-group">
                    <label for="review-en">{{ t('reviewTextEn') }}
                        <span v-if="auto.status.text_fr" class="auto-translate">{{ t(auto.status.text_fr === 'done' ? 'translateDone' : 'translating') }}</span></label>
                    <textarea id="review-en" v-model="form.text_en" rows="3" maxlength="2000" />
                </div>
                <div class="review-add__end">
                    <HeroButton type="submit" primary iconClass="fas fa-plus" :label="t('reviewAdd')" :disabled="saving" />
                    <p class="review-add__hint text-body-s">{{ t('reviewsAdminHint') }}</p>
                </div>
            </form>
        </section>

        <p class="review-list__title eyebrow">{{ t('reviewsAddedTitle') }} · {{ state.reviews.length }}</p>
        <EditableTable :items="state.reviews" :columns="columns" :actions-label="t('actions')" :delete-label="t('delete')"
            :empty-message="t(loaded ? 'reviewsNone' : 'loading')" @update="update" @delete="remove" />
    </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { useAutoTranslate } from '@/composables/useAutoTranslate'
import { useLang } from '@/composables/useLang'
import { useReviewsAdmin } from '@/composables/useReviewsAdmin'
import { showConfirm, showFailure, showResult, showSuccess } from '@/utils/dialog'
import { todayIso } from '@/utils/display'

const lang = useLang()
const t = lang.getTranslation
const { state, loaded, addReview, updateReview, removeReview } = useReviewsAdmin()

// 0: a review received without a mark (an email, a message), shown without stars
const marks = computed(() => [5, 4, 3, 2, 1, 0].map(value => ({ value, label: value ? t('reviewStars', { count: value }) : t('reviewNoMark') })))
const empty = () => ({ author: '', role: '', rating: 0, review_date: todayIso(), text_fr: '', text_en: '' })
const form = reactive(empty())
const saving = ref(false)
const auto = useAutoTranslate(form, [['text_fr', 'text_en']])

const dayOf = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(lang.current.value, { timeZone: 'UTC' })

const columns = computed(() => [
    { key: 'author', label: t('reviewAuthor') },
    { key: 'role', label: t('reviewRole'), mobile: 'plain' },
    { key: 'rating', label: t('reviewRating'), type: 'select', options: marks.value, formatter: (r: Record<string, any>) => marks.value.find(mark => mark.value === Number(r.rating))?.label },
    { key: 'review_date', label: t('reviewDate'), inputType: 'date', formatter: (r: Record<string, any>) => dayOf(r.review_date) },
    { key: 'shown', label: t('reviewShown'), type: 'select', options: [{ value: 1, label: t('yes') }, { value: 0, label: t('no') }], formatter: (r: Record<string, any>) => t(r.shown ? 'yes' : 'no') },
    { key: 'text_fr', label: t('reviewTextFr'), inputType: 'textarea', detail: true },
    { key: 'text_en', label: t('reviewTextEn'), inputType: 'textarea', detail: true, formatter: (r: Record<string, any>) => r.text_en || '-' },
])

const add = async () => {
    saving.value = true
    const res = await addReview({ ...form })
    saving.value = false
    if (!res.success) return showFailure(t(res.error ?? '') || t('saveFailed'))
    Object.assign(form, empty())
    auto.reset()
    showSuccess(t(state.value.settings.shown ? 'reviewAdded' : 'reviewAddedHidden'))
}

const update = async ({ item, field, value }: { item: Record<string, any>, field: string, value: any }) => {
    if (value === item[field]) return
    const res = await updateReview(item.id, { [field]: value })
    await showResult(res, t('saveSuccess'), t(res.error ?? '') || t('saveFailed'))
}

const remove = async (item: Record<string, any>) => {
    if (!(await showConfirm(t('reviewDeleteConfirm', { name: item.author }), { okLabel: t('dialogDelete') }))) return
    await showResult(await removeReview(item.id), t('deleteSuccess'), t('deleteFailed'))
}
</script>

<style scoped>
/* The whole panel scrolls inside the modal: its tabs and its button « Close » stay in place */
.reviews-own {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: var(--modal-gap);
}

.reviews-own > * {
    flex-shrink: 0;
}

/* Tablet upright and phone: one scroll only, the one of the modal (TableModal) */
@media (max-width: 768px) {
    .reviews-own {
        flex: none;
    }
}

/* The form: two fields per line on a computer, one on a phone; the button and the hint under them */
.review-add {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding-bottom: var(--modal-gap);
    border-bottom: 1px solid var(--line);
}

.review-add .eyebrow,
.review-list__title {
    margin: 0;
}

.review-add__form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--modal-gap) 1.5rem;
}

.review-add__form .form-group {
    margin: 0;
}

.review-add__end {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.5rem;
    grid-column: 1 / -1;
}

.review-add__hint {
    flex: 1 1 18rem;
    margin: 0;
    color: var(--paper-muted);
}

.review-add .auto-translate {
    margin-left: 0.5rem;
    color: var(--accent);
}

@media (max-width: 600px) {
    .review-add__form {
        grid-template-columns: 1fr;
    }
}
</style>
