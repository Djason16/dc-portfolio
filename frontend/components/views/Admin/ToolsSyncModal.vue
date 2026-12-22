<template>
    <!-- Admin > Outils DC: the catalog of the tools on sale (a released tool is added by itself, every hour): its lowest
         version still allowed (click to change it), its price, « Prix et offres », then the last sync and its report and
         « Synchroniser maintenant » (server/helpers/ToolsSyncHelper.ts). The keys of the people are in Licences DC -->
    <TableModal :show="show" :title="t('adminToolsSync')" max-width="1200px" @close="emit('close')">
        <p class="tools-sync__help text-body-s">{{ t('toolsSyncHelp') }}</p>

        <EditableTable :items="status.products" :columns="columns" :show-actions="false" :empty-message="t('toolsSyncNever')"
            @update="handleUpdate" />

        <div class="tools-sync__last text-body-s">
            <span class="eyebrow">{{ t('toolsSyncLast') }}</span>
            <span v-if="!status.last">{{ t('toolsSyncNever') }}</span>
            <template v-else>
                <span>{{ date(status.last.at) }} · {{ t(status.last.ok ? 'toolsSyncOk' : 'toolsSyncFailed') }}</span>
                <span v-if="status.last.error" class="tools-sync__error">{{ status.last.error }}</span>
                <span v-for="(line, i) in status.last.lines" :key="i">{{ line }}</span>
                <span v-if="status.last.ok && !status.last.lines.length">{{ t('toolsSyncNothing') }}</span>
            </template>
        </div>

        <template #actions>
            <HeroButton iconClass="fas fa-euro-sign" :label="t('licensePricingButton')" @click="emit('open', 'pricing')" />
            <HeroButton primary iconClass="fas fa-rotate" :label="t(busy ? 'toolsSyncRunning' : 'toolsSyncNow')" :disabled="busy" @click="runNow" />
        </template>
    </TableModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import TableModal from '@/components/ui/Modal/TableModal.vue'
import EditableTable from '@/components/ui/Table/EditableTable.vue'
import { useLang } from '@/composables/useLang'
import { useLicenses } from '@/composables/useLicenses'
import { api } from '@/utils/api'
import { showResult } from '@/utils/dialog'

type Status = { last: { at: string, ok: boolean, error: string, lines: string[] } | null, products: { id: string, name: string, minVersion: string, priceMonth: number | null }[] }

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close', 'open'])
const { getTranslation: t } = useLang()
const { setVersion } = useLicenses()
const status = ref<Status>({ last: null, products: [] })
const busy = ref(false)

const date = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
const euros = (cents: number) => `${(cents / 100).toLocaleString('fr-FR')} €`

// The tools: name, lowest version still allowed (older ones show « Mise à jour obligatoire »), price per month
const columns = computed(() => [
    { key: 'name', label: t('toolsSyncTool'), disabled: true, mobile: 'plain' },
    { key: 'minVersion', label: t('toolsSyncMinVersion'), mobile: 'plain', tooltip: () => t('toolsSyncMinVersionHint') },
    { key: 'priceMonth', label: t('toolsSyncPrice'), disabled: true, mobile: 'tag', formatter: (p: Record<string, any>) => p.priceMonth ? `${euros(p.priceMonth)} / ${t('toolsSyncMonth')}` : '-' },
])

const handleUpdate = async ({ item, value }: { item: Record<string, any>, value: any }) => {
    const version = String(value || '').trim()
    if (!version || version === item.minVersion) return
    const res = await setVersion(item.id, version)
    if (res.success) item.minVersion = version
    await showResult(res, t('licenseMinVersionSaved'), t(res.error || 'saveFailed'))
}

const load = async () => {
    const res = await api.get('/tools/sync')
    if (res.success) status.value = { last: res.last, products: res.products }
}

const runNow = async () => {
    busy.value = true
    const res = await api.post('/tools/sync', {})
    busy.value = false
    if (res.success) status.value = { last: res.last, products: res.products }
    await showResult(res.success && res.report?.ok ? res : { success: false }, t('toolsSyncOk'), t('toolsSyncFailed'))
}

watch(() => props.show, open => open && load(), { immediate: true })
</script>

<style scoped>
.tools-sync__help {
    margin: 0;
    color: var(--paper-muted);
}

.tools-sync__last {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    padding: 1rem;
    background: var(--panel);
    color: var(--paper-muted);
}

.tools-sync__error {
    color: var(--accent-yellow);
}
</style>
