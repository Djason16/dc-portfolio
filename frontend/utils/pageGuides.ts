/*
 * Guides under the form of a page (GuideList): their parts, each in the shape of what it explains.
 *   steps: what follows in order, on a line        rows: a subject and its answer        panel: the way to reach Djason
 * Texts: "<prefix><name>Title" and "<prefix><name>Text" (plugins/translations/pages/payMe.ts, admin/dashboard.ts).
 */
// open: key of the button under the text and what it opens (GUIDE_TOOLS below, admin only); lead: the answer that matters most
export interface GuideItem { name: string, icon?: string, open?: string, lead?: boolean }
export interface GuidePart { name: string, kind: 'steps' | 'rows' | 'panel', items?: GuideItem[], note?: boolean }
export interface Guide { prefix: string, parts: GuidePart[] }

const rows = (...names: string[]): GuideItem[] => names.map(name => ({ name }))

export const PAY_GUIDE: Guide = {
    prefix: 'payGuide',
    parts: [
        { name: 'Steps', kind: 'steps', items: [
            { name: 'Amount', icon: 'fa-solid fa-tags' },
            { name: 'Card', icon: 'fa-solid fa-credit-card' },
            { name: 'Receipt', icon: 'fa-solid fa-envelope' },
        ] },
        { name: 'Safe', kind: 'rows', items: [{ name: 'Security', lead: true }, ...rows('Fees', 'Currency')] },
        { name: 'Cases', kind: 'rows', items: rows('Plan', 'Transfer', 'Mistake', 'Refund') },
        { name: 'Help', kind: 'panel' },
    ],
}

export const ADMIN_GUIDE: Guide = {
    prefix: 'adminGuide',
    parts: [
        { name: 'Daily', kind: 'rows', items: [...rows('Todo', 'Buttons'), { name: 'Settings', open: 'adminGuideShowSettings' }] },
        { name: 'Quote', kind: 'steps', items: [
            { name: 'Draft', icon: 'fa-solid fa-pen', open: 'adminQuickQuote' },
            { name: 'Contract', icon: 'fa-solid fa-folder-open' },
            { name: 'Send', icon: 'fa-solid fa-envelope' },
            { name: 'Signed', icon: 'fa-solid fa-check' },
            { name: 'Paid', icon: 'fa-solid fa-credit-card' },
        ] },
        { name: 'Missions', kind: 'steps', items: [
            { name: 'Note', icon: 'fa-solid fa-briefcase', open: 'adminQuickMission' },
            { name: 'Bill', icon: 'fa-solid fa-folder-open' },
            { name: 'BillSend', icon: 'fa-solid fa-envelope' },
        ] },
        // The days of server/helpers/ReminderHelper.ts
        { name: 'Due', kind: 'steps', note: true, items: [
            { name: 'DueBefore', icon: 'fa-solid fa-clock' },
            { name: 'DueDay', icon: 'fa-solid fa-calendar-check' },
            { name: 'DueLate', icon: 'fa-solid fa-arrows-rotate' },
        ] },
        { name: 'Auto', kind: 'rows', items: rows('AutoPaid', 'AutoExpiry', 'AutoUnsigned') },
        { name: 'Safe', kind: 'rows', items: [{ name: 'Password', open: 'adminGuideChangePassword' }, { name: 'Env', open: 'adminGuideSeeEnv' }] },
    ],
}

// Tool of the admin opened by each button of its guide (Admin.vue)
export const GUIDE_TOOLS: Record<string, { tool: string, props?: Record<string, unknown> }> = {
    adminQuickQuote: { tool: 'billing', props: { create: 'quote' } },
    adminQuickMission: { tool: 'mission' },
    adminGuideChangePassword: { tool: 'password' },
    adminGuideSeeEnv: { tool: 'env' },
}
