import { defineStore } from 'pinia'
import { siteSettingsActions } from './actions/siteSettingsActions'

/*
 * Information about the site owner, edited from the admin (Settings) and stored in the database (dc_settings):
 * identity, legal details and social links. Loaded once by components/layout/AppShell, read with useSite().
 *
 * A new setting: add it here, to SETTING_KEYS of server/helpers/SettingsHelper.js
 * and to the fields of components/views/Admin/SettingsModal.vue (with its texts in plugins/translations/pages/admin/settings.js).
 */
export const useSiteSettingsStore = defineStore('siteSettings', {
    state: () => ({
        values: {
            // Identity
            name: '',
            email: '',
            phone: '',
            birthDate: '',
            // The public gets the age instead of the birth date (server/controllers/SettingsController.ts)
            age: '',
            // Legal and billing details (legal pages, documents)
            siret: '',
            tva: '',
            address: '',
            invoiceAddress: '',
            // Area shown on the public pages ("Hauts-de-France, France"), worked out from the address by the server
            area: '',
            // '1': the address is the town and country of the billing address
            sameAddress: '',
            // Social links of the footer, in their order: JSON [{ network, url, label? }] (utils/socialNetworks.ts)
            socialLinks: '',
            // Photo of "About me" uploaded from the admin (empty: public/images/about-me.webp)
            aboutPhoto: '',
            // CV in PDF uploaded from the admin, served at /cv (empty: no CV, its link is hidden)
            cvFile: '',
            // Consumer mediator printed in the terms (CGV)
            mediatorName: '',
            mediatorAddress: '',
            mediatorUrl: '',
            // Numbers of the documents (JSON, utils/numbering.js; empty: DE-2026-0001, FA-..., CO-...)
            numbering: '',
            // Status of the owner for the legal interest rate: 'individual', else professional (admin > Rates), admin only
            creditorType: '',
            // Library of contract clauses (JSON [{ id, title, text }], utils/contractClauses.ts; empty: the starting one), admin only
            contractClauses: '',
        },
        // true once read from the API
        loaded: false,
    }),
    actions: siteSettingsActions,
})
