<!-- Admin dashboard, the simplest first: what waits for you (one click opens it at its next step), the four things made the most
     (quote, invoice, mission, client), the tools of the work and of the site, then the settings folded, then logout.
     A list opens its form itself (New / Edit) and comes back when the form closes. -->
<template>
    <OtherSectionLayout pageTitleKey="adminTitle" pageSubtitleKey="adminSubtitle" :sections="adminSections">
        <template #custom-content>
            <!-- Every name of the cards of tools the same size: the longest word of all of them (card-grid.css) -->
            <div class="admin-dashboard" :style="{ '--letters': toolLetters }">
                <!-- Reminder: the consumer mediator is required with individuals (shown in the terms) -->
                <p v-if="!site.mediatorName" class="admin-reminder text-body-s">{{ t('mediatorMissing') }}</p>
                <!-- The Google listing no longer follows the closings (refused, access over) -->
                <p v-if="googleProblem" class="admin-reminder text-body-s">{{ t('googleProblem') }}</p>

                <!-- What waits for you, and what the server does alone -->
                <AdminTodo :refresh="refreshTodo" @open="openTodo" />

                <!-- The four things made the most -->
                <div class="admin-quick">
                    <HeroButton v-for="action in QUICK" :key="action.key" :primary="action.primary" :iconClass="action.icon" :label="t(action.key)"
                        @click="(e: MouseEvent) => openTool(action.tool, e, action.props)" />
                </div>

                <!-- One part per task, its tools in the card grid of the site, rising one after the other; the settings folded -->
                <section v-for="(group, g) in shownGroups" :key="group.key" class="admin-group">
                    <p class="admin-group__label eyebrow">{{ padIndex(g) }} · {{ t(group.key) }}</p>
                    <ul class="admin-nav card-grid card-grid--large">
                        <li v-for="(id, i) in group.tools" :key="id" v-reveal class="admin-nav__item"
                            :style="{ '--reveal-delay': `calc(var(--reveal-stagger) * ${i % 4})` }">
                            <ToolCard :icon="TOOLS[id]!.icon ?? ''" :code="padIndex(i, group.code)"
                                :title="t(TOOLS[id]!.textKey)" :aria-label="t(TOOLS[id]!.textKey)" :text="t(TOOLS[id]!.textKey)"
                                :hint="t(`adminHint_${id}`)" :hide-content="active === id" @click="e => openTool(id, e)" />
                        </li>
                    </ul>
                </section>

                <button type="button" class="admin-settings-toggle text-label" :aria-expanded="showSettings" @click="showSettings = !showSettings">
                    {{ t(showSettings ? 'adminHideSettings' : 'adminShowSettings') }} {{ showSettings ? '↑' : '↓' }}
                </button>

                <!-- Logout -->
                <div class="login-buttons">
                    <HeroButton :label="t(loggingOut ? 'loggingOut' : 'logoutButton')" :ariaLabel="t('logoutButton')"
                        iconClass="fas fa-sign-out-alt" :disabled="loggingOut" @click="signOut" />
                </div>

                <MessageBox :message="translatedMessage" />

                <!-- One modal per tool (components/views/Admin) -->
                <component v-for="(tool, id) in TOOLS" :key="id" :is="tool.component" v-bind="active === id ? toolProps : {}"
                    :show="active === id" :active-button="activeButton"
                    v-on="tool.opens ? { open: (next: string, props: Record<string, unknown>) => openFrom(id, next, props) } : {}" @close="closeTool" />
            </div>
        </template>
    </OtherSectionLayout>
</template>

<script setup lang="ts">
// Styles of the admin tools, loaded with this page only (not with the public pages)
import '@/assets/css/admin.css'
import { goToPage } from '@/composables/useAuth'
import { MESSAGE_DELAY, afterMessage } from '@/utils/feedback'
import { longestWord, padIndex } from '@/utils/display'
import { useSite } from '@/composables/useSite'
import { useLang } from '@/composables/useLang'
import { computed, ref, shallowRef } from 'vue'
import { useGoogleListing } from '@/composables/useGoogleListing'
import AdminTodo from '@/components/views/Admin/AdminTodo.vue'
import HeroButton from '@/components/ui/Button/HeroButton.vue'
import ToolCard from '@/components/ui/Button/ToolCard.vue'
import MessageBox from '@/components/ui/Message/MessageBox.vue'
import OtherSectionLayout from '@/components/ui/SectionLayout/OtherSectionLayout.vue'
import AvailabilityModal from '@/components/views/Admin/Availability/AvailabilityModal.vue'
import BillingModal from '@/components/views/Admin/Billing/BillingModal.vue'
import BookingModal from '@/components/views/Admin/Booking/BookingModal.vue'
import CitiesModal from '@/components/views/Admin/CitiesModal.vue'
import CityFaqModal from '@/components/views/Admin/CityFaqModal.vue'
import CityFaqsModal from '@/components/views/Admin/CityFaqsModal.vue'
import CityFormModal from '@/components/views/Admin/CityFormModal.vue'
import ClientListModal from '@/components/views/Admin/ClientListModal.vue'
import CreateClientModal from '@/components/views/Admin/CreateClientModal.vue'
import CreateMissionModal from '@/components/views/Admin/CreateMissionModal.vue'
import CreateProjectModal from '@/components/views/Admin/CreateProjectModal.vue'
import EnvModal from '@/components/views/Admin/EnvModal.vue'
import EinvoiceModal from '@/components/views/Admin/EinvoiceModal.vue'
import LoungeModal from '@/components/views/Admin/LoungeModal.vue'
import LicensesModal from '@/components/views/Admin/LicensesModal.vue'
import LicenseGiftModal from '@/components/views/Admin/LicenseGiftModal.vue'
import LicensePricingModal from '@/components/views/Admin/LicensePricingModal.vue'
import LicenseOfferModal from '@/components/views/Admin/LicenseOfferModal.vue'
import SettingsModal from '@/components/views/Admin/SettingsModal.vue'
import SkillsModal from '@/components/views/Admin/SkillsModal.vue'
import TextsModal from '@/components/views/Admin/TextsModal.vue'
import InterestRatesListModal from '@/components/views/Admin/InterestRatesListModal.vue'
import MissionListModal from '@/components/views/Admin/MissionListModal.vue'
import NumberingModal from '@/components/views/Admin/NumberingModal.vue'
import ContractClausesModal from '@/components/views/Admin/ContractClausesModal.vue'
import PasswordModal from '@/components/views/Admin/PasswordModal.vue'
import ProjectListModal from '@/components/views/Admin/ProjectListModal.vue'
import ToolsSyncModal from '@/components/views/Admin/ToolsSyncModal.vue'
import TelegramModal from '@/components/views/Admin/TelegramModal.vue'
import GoogleBusinessModal from '@/components/views/Admin/GoogleBusinessModal.vue'
import { useAuth } from '@/composables/useAuth'
import { useMessage } from '@/composables/useMessage'

const { getTranslation: t } = useLang()
const site = useSite()

const { logout } = useAuth()
const { translatedMessage, showMessage, clearMessage } = useMessage()

/*
 * Every tool and its modal. The forms (client, mission, project) have no card: their list opens them (emit('open', id, props), opens: true).
 * A new tool: its modal here, its id in a group below, its texts adminXxx / adminHint_<id> (plugins/translations/pages/admin/dashboard.js).
 */
// A tool of the admin: its card and its modal
type Tool = { opens?: boolean, icon?: string, textKey: string, component: Component, [key: string]: unknown }
const TOOLS: Record<string, Tool> = {
    clients: { opens: true, icon: 'fas fa-users', textKey: 'adminClients', component: ClientListModal },
    client: { textKey: 'adminCreateClients', component: CreateClientModal },
    missions: { opens: true, icon: 'fas fa-tasks', textKey: 'adminMissions', component: MissionListModal },
    mission: { textKey: 'adminCreateMissions', component: CreateMissionModal },
    billing: { icon: 'fas fa-file-invoice-dollar', textKey: 'adminBilling', component: BillingModal },
    einvoice: { opens: true, icon: 'fas fa-file-code', textKey: 'adminEinvoice', component: EinvoiceModal },
    numbering: { icon: 'fas fa-hashtag', textKey: 'adminNumbering', component: NumberingModal },
    clauses: { icon: 'fas fa-pen-nib', textKey: 'adminContractClauses', component: ContractClausesModal },
    rates: { icon: 'fas fa-percent', textKey: 'adminInterestRates', component: InterestRatesListModal },
    availability: { icon: 'fas fa-calendar-alt', textKey: 'adminAvailability', component: AvailabilityModal },
    bookings: { icon: 'fas fa-calendar-check', textKey: 'adminBookings', component: BookingModal },
    lounge: { icon: 'fas fa-video', textKey: 'adminLounge', component: LoungeModal },
    licenses: { opens: true, icon: 'fas fa-key', textKey: 'adminLicenses', component: LicensesModal },
    license: { textKey: 'adminGiftLicense', component: LicenseGiftModal },
    pricing: { opens: true, textKey: 'licensePricingButton', component: LicensePricingModal },
    offer: { textKey: 'licenseNewOffer', component: LicenseOfferModal },
    toolsSync: { opens: true, icon: 'fas fa-rotate', textKey: 'adminToolsSync', component: ToolsSyncModal },
    projects: { opens: true, icon: 'fas fa-folder-open', textKey: 'adminProjects', component: ProjectListModal },
    project: { textKey: 'adminCreateProjects', component: CreateProjectModal },
    skills: { icon: 'fas fa-layer-group', textKey: 'adminSkills', component: SkillsModal },
    cities: { opens: true, icon: 'fas fa-map-location-dot', textKey: 'adminCities', component: CitiesModal },
    city: { textKey: 'adminCityForm', component: CityFormModal },
    cityFaqs: { opens: true, textKey: 'adminCityFaqs', component: CityFaqsModal },
    cityFaq: { textKey: 'adminCityFaq', component: CityFaqModal },
    texts: { icon: 'fas fa-pen-to-square', textKey: 'adminTexts', component: TextsModal },
    settings: { icon: 'fas fa-id-card', textKey: 'adminSettings', component: SettingsModal },
    telegram: { icon: 'fab fa-telegram', textKey: 'adminTelegram', component: TelegramModal },
    google: { icon: 'fab fa-google', textKey: 'adminGoogle', component: GoogleBusinessModal },
    password: { icon: 'fas fa-key', textKey: 'adminPassword', component: PasswordModal },
    env: { icon: 'fas fa-cog', textKey: 'adminEnvironment', component: EnvModal },
}

// Cards of the dashboard, by task (code: prefix of the cards, TR-01...); the settings only when unfolded
const GROUPS = [
    { key: 'adminGroupWork', code: 'TR', tools: ['billing', 'einvoice', 'clients', 'missions', 'licenses', 'toolsSync'] },
    { key: 'adminGroupSite', code: 'SI', tools: ['projects', 'skills', 'cities', 'texts', 'availability', 'bookings', 'lounge'] },
    { key: 'adminGroupSettings', code: 'RE', tools: ['settings', 'telegram', 'google', 'numbering', 'clauses', 'rates', 'password', 'env'], folded: true },
]
const showSettings = ref(false)
const shownGroups = computed(() => GROUPS.filter(group => !group.folded || showSettings.value))

// The four things made the most: straight to the new document, mission or client
const QUICK = [
    { key: 'adminQuickQuote', icon: 'fas fa-file-signature', tool: 'billing', props: { create: 'quote' }, primary: true },
    { key: 'adminQuickInvoice', icon: 'fas fa-file-invoice', tool: 'billing', props: { create: 'invoice' } },
    { key: 'adminQuickMission', icon: 'fas fa-plus', tool: 'mission', props: {} },
    { key: 'adminQuickClient', icon: 'fas fa-user-plus', tool: 'client', props: {} },
]

// A line of "To do": its document at its next step, or a new invoice of the missions of its client (ticked at once)
const openTodo = (item: Record<string, any>, e: Event) => item.id
    ? openTool('billing', e, { openId: item.id })
    : openTool('billing', e, { create: 'invoice', clientId: item.clientId, pick: true })
// Read again when a tool closes
const refreshTodo = ref(0)

// The longest word of the names of every card of tools
const toolLetters = computed(() => longestWord(GROUPS.flatMap(group => group.tools.map(id => t(TOOLS[id]!.textKey)))))

// Open tool, its props, the card it grows from, and the lists to come back to when a form closes
// (a stack: Licences > Prices and offers > New offer comes back step by step)
const active = ref<any>(null)
const toolProps = shallowRef({})
const returnTo = ref<string[]>([])
const activeButton = ref<any>(null)
const loggingOut = ref(false)

const openTool = (id: string, e: Event, props = {}) => {
    activeButton.value = e?.currentTarget || null
    returnTo.value = []
    toolProps.value = props
    active.value = id
}

// A list opens its form (New / Edit): the list comes back when the form closes
const openFrom = (from: string, id: string, props: Record<string, unknown> = {}) => {
    returnTo.value = [...returnTo.value, from]
    toolProps.value = props
    active.value = id
}

// Closing a form opened from a list goes back to the list; "saved" comes after "close": nothing more to do
const closeTool = () => {
    if (!active.value) return
    const back = returnTo.value.at(-1) ?? null
    returnTo.value = returnTo.value.slice(0, -1)
    toolProps.value = {}
    active.value = back
    if (back) return
    refreshTodo.value++
    checkGoogle()
}

// Google listing: a red line while a copy of the closings fails; its window opens on the way back from the page of Google
const { problem: googleProblem, check: checkGoogle } = useGoogleListing(result => {
    toolProps.value = { result }
    active.value = 'google'
})

// Logs out (useAuth redirects to the login page)
const signOut = async () => {
    clearMessage()
    loggingOut.value = true
    const ok = await logout()
    showMessage(ok ? 'success' : 'error', ok ? 'logoutSuccess' : 'logoutError', MESSAGE_DELAY)
    if (!ok) return (loggingOut.value = false)
    // Read first, then home (the button stays busy meanwhile)
    await afterMessage()
    goToPage('/')
}

// How the admin works, in a few steps (adminSection1Title... in plugins/translations/pages/admin/dashboard.js)
const adminSections = Array.from({ length: 5 }, (_, i) => ({ titleKey: `adminSection${i + 1}Title`, contentKey: `adminSection${i + 1}Content` }))
</script>

<style scoped>
.admin-dashboard {
    text-align: left;
}

/* A missing required setting, on a red mark */
.admin-reminder {
    margin: 0 0 2rem;
    padding: 0.9rem 1.1rem;
    border-left: 2px solid #e74c3c;
    background: var(--panel);
    color: #ffb4a8;
}

/* A part of the dashboard: its mint label over a rule, then its cards */
.admin-group {
    margin-bottom: 3.5rem;
}

.admin-group__label {
    margin: 0 0 1.25rem;
    padding-bottom: 0.8rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    color: var(--mint);
}

.admin-group:last-of-type {
    margin-bottom: 5rem;
}

/* The four things made the most, under "To do" */
.admin-quick {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-bottom: 3.5rem;
}

/* Unfolds the settings */
.admin-settings-toggle {
    display: block;
    margin: -1.5rem 0 3.5rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--accent);
    cursor: pointer;
}

.admin-settings-toggle:focus-visible {
    color: var(--fg);
}

@media (hover: hover) and (pointer: fine) {
    .admin-settings-toggle:hover {
        color: var(--fg);
    }
}

.login-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
}
</style>
