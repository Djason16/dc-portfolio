<!-- What a draft contract changes from the model (utils/contractClauses.ts), in two blocks:
1. the ready-made options of its service, each with the article it changes;
2. its particular conditions (article 15): numbered as in the contract, the [parts to fill in] counted, a library clause
   read before it is added -->
<template>
    <section class="editor-clauses">
        <!-- 1. Options -->
        <div class="editor-clauses__block">
            <div class="editor-clauses__head">
                <p class="eyebrow">{{ t('billContractOptions') }}</p>
                <p class="editor-clauses__hint text-body-s">{{ t('billContractOptionsHint') }}</p>
            </div>
            <label v-for="key in variantsFor(serviceType)" :key="key" class="editor-clauses__option" :class="{ 'is-on': variants.includes(key) }">
                <input type="checkbox" :checked="variants.includes(key)" @change="toggle(key)" />
                <span class="editor-clauses__option-text">
                    <span class="editor-clauses__option-name text-body">
                        {{ t(`billVariant_${key}`) }}
                        <span class="editor-clauses__tag text-label">{{ t('billArticleTag', { n: articleNumber(variantArticle(key)) }) }}</span>
                    </span>
                    <span class="editor-clauses__hint text-body-s">{{ t(`billVariantHint_${key}`) }}</span>
                </span>
            </label>
        </div>

        <!-- 2. Particular conditions -->
        <div class="editor-clauses__block">
            <div class="editor-clauses__head">
                <p class="eyebrow">{{ t('billParticularTitle', { n: particularNumber }) }}</p>
                <p class="editor-clauses__hint text-body-s">{{ t('billParticularHint') }}</p>
            </div>

            <p v-if="!clauses.length" class="editor-clauses__empty text-body-s">{{ t('billParticularEmpty') }}</p>

            <div v-for="(clause, i) in clauses" :key="i" class="editor-clauses__clause">
                <div class="editor-clauses__clause-head">
                    <span class="eyebrow">{{ particularNumber }}.{{ i + 1 }}</span>
                    <span v-if="left(clause)" class="editor-clauses__left text-label">{{ t('billClauseLeft', { count: left(clause) }) }}</span>
                    <span class="editor-clauses__moves">
                        <IconButton v-if="i > 0" icon="chevron-up" size="tiny" :label="t('billClauseUp')" @click="move(i, -1)" />
                        <IconButton v-if="i < clauses.length - 1" icon="chevron-down" size="tiny" :label="t('billClauseDown')" @click="move(i, 1)" />
                        <IconButton icon="trash" size="tiny" variant="danger" :label="t('billClauseRemove')" @click="remove(i)" />
                    </span>
                </div>
                <input v-model="clause.title" type="text" class="editor-clauses__title-input" :class="{ 'is-missing': placeholderCount(clause.title) }"
                    :placeholder="t('billClauseTitle')" :aria-label="t('billClauseTitle')" maxlength="150" @input="emitClauses" />
                <textarea v-model="clause.text" rows="6" :class="{ 'is-missing': placeholderCount(clause.text) }" :placeholder="t('billClauseText')"
                    :aria-label="t('billClauseText')" maxlength="5000" @input="emitClauses"></textarea>

                <!-- Each [part to fill in], in red, with its own field: Enter (or leaving the field) puts the value in its place -->
                <div v-if="gaps(clause).length" class="editor-clauses__gaps">
                    <p class="editor-clauses__gaps-title text-label">{{ t('billClauseGapsTitle') }}</p>
                    <label v-for="(gap, k) in gaps(clause)" :key="`${i}-${gap.where}-${gap.index}-${gap.text}-${k}`" class="editor-clauses__gap">
                        <span class="editor-clauses__gap-name text-body-s">[{{ gap.text }}]</span>
                        <input type="text" :placeholder="t('billClauseGapValue')" :aria-label="gap.text"
                            @keydown.enter.prevent="fill(i, gap, $event)" @change="fill(i, gap, $event)" />
                    </label>
                </div>
            </div>

            <!-- Add: a clause of the library, read first, or one written here -->
            <div class="editor-clauses__add">
                <label for="clause-pick" class="text-label">{{ t('billClauseFromLibrary') }}</label>
                <select id="clause-pick" v-model="picked">
                    <option value="">{{ t('billClausePick') }}</option>
                    <option v-for="c in library" :key="c.id" :value="c.id">{{ c.title }}</option>
                </select>
                <p v-if="pickedClause" class="editor-clauses__preview text-body-s">{{ pickedClause.text }}</p>
                <div class="editor-clauses__buttons">
                    <HeroButton v-if="pickedClause" primary iconClass="fas fa-plus" :label="t('billClauseAdd')" @click="addFromLibrary" />
                    <HeroButton iconClass="fas fa-pen" :label="t('billClauseEmpty')" @click="add({ title: '', text: '' })" />
                </div>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { ContractClause } from '@/utils/contractClauses'
import { computed, ref } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import IconButton from '@/components/ui/Button/IconButton.vue'
import { useLang } from '@/composables/useLang'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { articleNumber, clauseLibrary, fillPlaceholder, placeholderCount, placeholdersOf, variantArticle, variantsFor } from '@/utils/contractClauses'

const variants = defineModel('variants', { type: Array as PropType<string[]>, default: () => [] })
const clauses = defineModel('clauses', { type: Array as PropType<ContractClause[]>, default: () => [] })
defineProps({
    // web, video or repair: the options offered
    serviceType: { type: String, default: 'web' },
})

const lang = useLang()
const t = lang.getTranslation
const siteSettings = useSiteSettingsStore()

// Number of the particular conditions in the contract (after every standard article)
const particularNumber = articleNumber('particular')
// The saved library (admin > Contract clauses), or the starting one; the clause picked, shown before it is added
const library = computed(() => clauseLibrary(siteSettings.values.contractClauses, lang.current.value))
const picked = ref('')
const pickedClause = computed(() => library.value.find(c => c.id === picked.value) || null)
// [Parts to fill in] still in a clause
const left = (clause: ContractClause) => placeholderCount(`${clause.title}\n${clause.text}`)

// The [parts to fill in] of a clause, of its title then its text, with their place in it
type Gap = { where: 'title' | 'text', index: number, text: string }
const gaps = (clause: ContractClause): Gap[] => (['title', 'text'] as const)
    .flatMap(where => placeholdersOf(clause[where]).map((text, index) => ({ where, index, text })))
// The value typed for a part takes its place (an empty field changes nothing)
const fill = (i: number, gap: Gap, event: Event) => {
    const input = event.target as HTMLInputElement
    const value = input.value.trim()
    if (!value) return
    input.value = ''
    const clause = clauses.value[i]!
    clause[gap.where] = fillPlaceholder(clause[gap.where], gap.index, value)
    emitClauses()
}

const toggle = (key: string) => {
    variants.value = variants.value.includes(key) ? variants.value.filter(k => k !== key) : [...variants.value, key]
}

// The clauses are changed in place: a new array tells the parent (preview)
const emitClauses = () => { clauses.value = [...clauses.value] }
const add = (clause: ContractClause) => { clauses.value = [...clauses.value, clause] }
const remove = (i: number) => { clauses.value = clauses.value.filter((_, j) => j !== i) }
const move = (i: number, step: number) => {
    const list = [...clauses.value]
    const [clause] = list.splice(i, 1)
    list.splice(i + step, 0, clause!)
    clauses.value = list
}
// A copy of the library clause: changing it here never changes the library
const addFromLibrary = () => {
    if (pickedClause.value) add({ title: pickedClause.value.title, text: pickedClause.value.text })
    picked.value = ''
}
</script>
