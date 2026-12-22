<template>
    <!-- Library of particular conditions of the contracts (utils/contractClauses.ts; saved in admin settings, key "contractClauses"):
         a title and a text each, added in one click to a draft contract, where its copy can be changed -->
    <FormModal :show="show" :title="t('clausesTitle')" :message="translatedMessage" :loading="saving" @close="emit('close')" @submit="save">
        <p class="clauses__hint text-body-s">{{ t('clausesHint') }}</p>

        <div v-for="(clause, i) in form" :key="clause.id" class="clauses__clause">
            <div class="clauses__head">
                <span class="eyebrow">{{ padIndex(i) }}</span>
                <IconButton icon="trash" variant="danger" :label="t('clausesRemove')" @click="form.splice(i, 1)" />
            </div>
            <input v-model="clause.title" type="text" maxlength="150" :placeholder="t('billClauseTitle')" :aria-label="t('billClauseTitle')" />
            <textarea v-model="clause.text" rows="6" maxlength="5000" :placeholder="t('billClauseText')" :aria-label="t('billClauseText')"></textarea>
        </div>

        <div class="clauses__buttons">
            <HeroButton iconClass="fas fa-plus" :label="t('clausesAdd')" @click="add" />
            <HeroButton iconClass="fas fa-undo" :label="t('clausesReset')" @click="reset" />
        </div>
    </FormModal>
</template>

<script setup lang="ts">
import type { LibraryClause } from '@/utils/contractClauses'
import { ref, watch } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import IconButton from '@/components/ui/Button/IconButton.vue'
import FormModal from '@/components/ui/Modal/FormModal.vue'
import { useLang } from '@/composables/useLang'
import { useMessage } from '@/composables/useMessage'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { clauseLibrary, defaultLibrary } from '@/utils/contractClauses'
import { showConfirm } from '@/utils/dialog'
import { padIndex } from '@/utils/display'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close'])
const lang = useLang()
const t = lang.getTranslation
const { translatedMessage, showMessage, clearMessage } = useMessage()
const siteSettings = useSiteSettingsStore()

const form = ref<LibraryClause[]>([])
const saving = ref(false)

// Each opening: the saved library (the starting one when never saved)
watch(() => props.show, open => {
    if (!open) return
    clearMessage()
    form.value = clauseLibrary(siteSettings.values.contractClauses, lang.current.value)
}, { immediate: true })

const add = () => { form.value.push({ id: `clause-${Date.now().toString(36)}`, title: '', text: '' }) }

// Back to the starting clauses (the ones written here are lost once saved)
const reset = async () => {
    if (await showConfirm(t('clausesResetConfirm'))) form.value = defaultLibrary(lang.current.value)
}

const save = async () => {
    clearMessage()
    // A clause left empty is dropped; a half-filled one is refused
    const kept = form.value.filter(c => c.title.trim() || c.text.trim())
    if (kept.some(c => !c.title.trim() || !c.text.trim())) return showMessage('error', 'clausesInvalid', 0)
    saving.value = true
    const res = await siteSettings.save({ contractClauses: JSON.stringify(kept) })
    saving.value = false
    if (!res.success) return showMessage('error', 'saveFailed', 0)
    form.value = kept
    showMessage('success', 'clausesSaved', 1500)
}
</script>

<style scoped>
.clauses__hint {
    margin: 0;
    color: var(--fg-muted);
}

/* One clause: its number and delete, then its title and text; on the ground of the modal (its buttons stay seen),
   a rule under it, as far from its text as from the next clause */
.clauses__clause {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-bottom: 1.75rem;
    border-bottom: 1px solid var(--line);
}

/* Computer: the same width as the other lists of the admin (Environnement, Outils DC: 72rem inside), minus the room
   kept for the scrollbar of the fields (1rem + the 10px bar) */
@media (min-width: 1025px) {
    .clauses__hint {
        width: min(calc(72rem - 1rem - 10px), 82vw);
    }
}

.clauses__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.clauses__head .eyebrow {
    color: var(--mint);
}

.clauses__clause textarea {
    resize: vertical;
}

.clauses__buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
}
</style>
