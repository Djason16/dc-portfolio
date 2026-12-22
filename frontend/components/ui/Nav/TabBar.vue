<!-- Tabs of a modal of the admin, a mint line under the open one (Bookings, Availability).
     The panel of a tab: id `${name}-panel-${tab.id}`, role tabpanel, aria-labelledby `${name}-tab-${tab.id}` -->
<template>
    <div class="tab-bar" role="tablist" :aria-label="label">
        <button v-for="tab in tabs" :id="`${name}-tab-${tab.id}`" :key="tab.id" type="button" role="tab" class="tab-bar__tab text-label"
            :class="{ 'is-active': current === tab.id }" :aria-selected="current === tab.id" :aria-controls="`${name}-panel-${tab.id}`"
            :tabindex="current === tab.id ? 0 : -1" @click="current = tab.id" @keydown.right.prevent="move(1)" @keydown.left.prevent="move(-1)">
            {{ t(tab.key) }}
        </button>
    </div>
</template>

<script setup lang="ts">
import { nextTick } from 'vue'
import { useLang } from '@/composables/useLang'

const props = defineProps<{ name: string, label: string, tabs: { id: string, key: string }[] }>()
const current = defineModel<string>({ required: true })
const { getTranslation: t } = useLang()

// Arrows of the keyboard: the tab beside, focused
const move = async (step: number) => {
    const index = (props.tabs.findIndex(tab => tab.id === current.value) + step + props.tabs.length) % props.tabs.length
    current.value = props.tabs[index]!.id
    await nextTick()
    document.getElementById(`${props.name}-tab-${current.value}`)?.focus()
}
</script>

<style scoped>
.tab-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.75rem;
    border-bottom: 1px solid var(--line);
}

.tab-bar__tab {
    min-height: 2.75rem;
    margin-bottom: -1px;
    padding: 0;
    border: none;
    border-bottom: 2px solid transparent;
    background: none;
    color: var(--fg-muted);
    cursor: pointer;
    transition: color var(--motion-fast) var(--ease), border-color var(--motion-fast) var(--ease);
}

.tab-bar__tab.is-active {
    border-bottom-color: var(--accent);
    color: var(--fg);
}

.tab-bar__tab:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
}

@media (hover: hover) and (pointer: fine) {
    .tab-bar__tab:hover {
        color: var(--fg);
    }
}
</style>
