/* Dashboard of the admin (Admin.vue): the cards of its tools by task, and its four main buttons */

// Cards of the dashboard, by task (code: prefix of the cards, TR-01...); the settings only when unfolded
export const GROUPS = [
    { key: 'adminGroupWork', code: 'TR', tools: ['billing', 'einvoice', 'clients', 'missions', 'licenses', 'toolsSync'] },
    { key: 'adminGroupSite', code: 'SI', tools: ['projects', 'skills', 'reviews', 'cities', 'texts', 'availability', 'bookings', 'lounge'] },
    { key: 'adminGroupSettings', code: 'RE', tools: ['settings', 'telegram', 'google', 'numbering', 'clauses', 'rates', 'password', 'env'], folded: true },
]

// The four things made the most: straight to the new document, mission or client
export const QUICK = [
    { key: 'adminQuickQuote', icon: 'fas fa-file-signature', tool: 'billing', props: { create: 'quote' }, primary: true },
    { key: 'adminQuickInvoice', icon: 'fas fa-file-invoice', tool: 'billing', props: { create: 'invoice' } },
    { key: 'adminQuickMission', icon: 'fas fa-plus', tool: 'mission', props: {} },
    { key: 'adminQuickClient', icon: 'fas fa-user-plus', tool: 'client', props: {} },
]
