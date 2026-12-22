import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
/*
 * Telegram alerts (official Bot API, free, no library): the e-mails the owner gets from the site can also come on Telegram, the ones
 * he picks (admin > Settings > Telegram, or /alertes in the bot). The messages give what the e-mails give (name, e-mail, phone,
 * message): the owner's own choice, written in the privacy policy.
 *   TelegramHelper.notify('booking', 'Nouvelle réservation…', buttons?)   to the linked chats, when this event is set to yes; never throws
 *   await TelegramHelper.sendTest()                                test message (button of the admin); readable error when Telegram refuses
 *   await TelegramHelper.state()                                   { on, chats, events } for the admin
 *   await TelegramHelper.linkStart() / linkCheck(code)             link a phone: t.me/<bot>?start=<code>, then its chat is saved
 *   TelegramHelper.parseEvents([...])                              checked values, null when one is wrong
 *
 * Key in the .env: TELEGRAM_BOT_TOKEN (given by @BotFather), read on each use (applied live from admin > Environment).
 * Online (https), the bot gets its messages by webhook (POST /api/telegram/webhook, TelegramController.ts, signed with a secret made
 * from the token): commands of TelegramBot.ts. In local (http), no webhook: the chat of a phone is found with getUpdates when linking.
 * One Telegram account open on two phones is one chat: both phones ring.
 */
const API = 'https://api.telegram.org'
const MAX_CHATS = 5
const LINK_MINUTES = 10
// Events that can come on Telegram too (the e-mail always goes); the new password link stays by e-mail only
export const TELEGRAM_EVENTS = ['loginCode', 'booking', 'bookingCancel', 'lounge', 'payment', 'autopayFailed', 'unsigned', 'withdrawal', 'license', 'support', 'toolsSync'] as const
export type TelegramEvent = (typeof TELEGRAM_EVENTS)[number]
// Never saved yet: the new bookings only
const DEFAULT_EVENTS: TelegramEvent[] = ['booking']

const token = () => process.env.TELEGRAM_BOT_TOKEN ?? ''
// Codes of the links being opened (code -> when it was asked, expiry, linked by the webhook), the last update read, the webhook set
const pending = new Map<string, { since: number, until: number, linked?: boolean }>()
let offset = 0
let hooked = ''
export type TelegramButton = { text: string, url?: string, callback_data?: string }

// One call of the Bot API; its description is given back when it refuses (the token never appears in an error)
const call = async <T>(method: string, body: Record<string, unknown> = {}): Promise<T> => {
    const response = await fetch(`${API}/bot${token()}/${method}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    })
    const data = await response.json().catch(() => ({})) as { ok?: boolean, result?: T, description?: string }
    if (!data.ok) throw new Error(data.description ?? `error ${response.status}`)
    return data.result as T
}

const site = () => (process.env.NUXT_PUBLIC_FRONTEND_DOMAIN ?? '').replace(/\/$/, '')
const online = () => site().startsWith('https://')
// Telegram only takes https links: the buttons to the site are left out in local
const usable = (rows: TelegramButton[][]) => rows.map(row => row.filter(b => !b.url || b.url.startsWith('https://'))).filter(row => row.length)

// The message alone (the bot already bears the site name), its buttons then one to the admin (when the site is online)
const send = (chat: string, message: string, buttons: TelegramButton[][] = []) => {
    const text = message.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 3500)
    const rows = usable([...buttons, [{ text: 'Ouvrir l\'admin', url: `${site()}/admin/` }]])
    return call('sendMessage', { chat_id: chat, text, disable_web_page_preview: true, ...(rows.length ? { reply_markup: { inline_keyboard: rows } } : {}) })
}

// The same message to every chat; gives back the errors (a refused chat does not stop the others)
const sendToAll = async (message: string, buttons: TelegramButton[][] = []) => {
    const { chats } = await TelegramHelper.state()
    const results = await Promise.allSettled(chats.map(chat => send(chat, message, buttons)))
    const errors = results.flatMap(result => result.status === 'rejected' ? [(result.reason as Error).message] : [])
    for (const error of errors) console.error(`Telegram not sent: ${message.slice(0, 40)} (${error})`)
    return { sent: chats.length - errors.length, errors }
}

// Saves a chat as linked (5 at most, the newest kept) and tells it
const saveChat = async (chat: string) => {
    const { chats } = await TelegramHelper.state()
    await SettingsHelper.save({ telegramChats: [...new Set([...chats, chat])].slice(-MAX_CHATS).join(',') })
    await send(chat, 'Ce compte est relié aux alertes du site. Tapez /aide pour les commandes.').catch(() => null)
}

export const TelegramHelper = {
    isConfigured: () => /^\d+:[\w-]{30,}$/.test(token()),
    call, send, online,

    /** Secret of the webhook, made from the token (a new token gives a new secret): Telegram sends it in a header */
    webhookSecret: () => createHmac('sha256', token()).update('telegram-webhook').digest('hex').slice(0, 48),

    isWebhookCall(header: string) {
        const expected = Buffer.from(TelegramHelper.webhookSecret())
        const given = Buffer.from(String(header))
        return TelegramHelper.isConfigured() && given.length === expected.length && timingSafeEqual(given, expected)
    },

    /** Online only: points the bot to the site and gives its command list (once per token and process) */
    async ensureWebhook() {
        if (!online() || !TelegramHelper.isConfigured() || hooked === token()) return
        await call('setWebhook', { url: `${site()}/api/telegram/webhook`, secret_token: TelegramHelper.webhookSecret(),
            allowed_updates: ['message', 'callback_query'], drop_pending_updates: true })
        await call('setMyCommands', { commands: TelegramBot.commands })
        hooked = token()
    },

    /** A "/start" received (webhook or getUpdates): links its chat when it carries a pending code, or is a bare private "/start"
        sent while a link is open (Telegram on a computer drops the code). True when linked. */
    async acceptStart(chat: string, chatType: string, text: string, date: number) {
        for (const [code, link] of pending) {
            if (link.until < Date.now() || link.linked) continue
            const bare = text === '/start' && chatType === 'private' && date * 1000 >= link.since - 5000
            if (text !== `/start ${code}` && !bare) continue
            link.linked = true
            await saveChat(chat)
            return true
        }
        return false
    },

    parseEvents(value: unknown) {
        if (!Array.isArray(value) || value.some(event => !TELEGRAM_EVENTS.includes(event))) return null
        return TELEGRAM_EVENTS.filter(event => value.includes(event))
    },

    async state() {
        const settings = await SettingsHelper.all()
        const events = settings.telegramEvents === '' ? DEFAULT_EVENTS
            : settings.telegramEvents === 'none' ? [] : String(settings.telegramEvents).split(',') as TelegramEvent[]
        return { on: TelegramHelper.isConfigured(), chats: String(settings.telegramChats ?? '').split(',').filter(Boolean), events }
    },

    /** Sends the message when Telegram is set up and this event set to yes; does not wait for Telegram, never throws. */
    notify(event: TelegramEvent, message: string, buttons: TelegramButton[][] = []) {
        if (!TelegramHelper.isConfigured()) return
        void TelegramHelper.state()
            .then(({ events }) => events.includes(event) ? sendToAll(message, buttons) : null)
            .catch(error => console.error(`Telegram not sent: ${event} (${(error as Error).message})`))
    },

    sendTest: () => sendToAll('Message d\'essai.'),

    /** A one-time link that opens the bot on the phone: t.me/<bot>?start=<code> (10 minutes); online, the webhook is set first */
    async linkStart() {
        await TelegramHelper.ensureWebhook()
        const bot = await call<{ username: string }>('getMe')
        const code = randomBytes(12).toString('hex')
        for (const [old, link] of pending) if (link.until < Date.now()) pending.delete(old)
        pending.set(code, { since: Date.now(), until: Date.now() + LINK_MINUTES * 60_000 })
        return { url: `https://t.me/${bot.username}?start=${code}`, code }
    },

    /** True once the phone pressed Start: told by the webhook online, read with getUpdates in local */
    async linkCheck(code: string) {
        const link = pending.get(code)
        if (!link || (link.until < Date.now() && !link.linked)) throw new Error('expired')
        if (!link.linked && !hooked) {
            type Update = { update_id: number, message?: { chat: { id: number, type: string }, date: number, text?: string } }
            const updates = await call<Update[]>('getUpdates', { offset, timeout: 0, allowed_updates: ['message'] })
            for (const { update_id, message } of updates) {
                offset = update_id + 1
                if (message?.text) await TelegramHelper.acceptStart(String(message.chat.id), message.chat.type, message.text.trim(), message.date)
            }
        }
        if (!link.linked) return false
        pending.delete(code)
        return true
    },

    unlinkAll: () => SettingsHelper.save({ telegramChats: '' }),

    /** "mar. 23 déc. 2026 à 14:00" on the clock of a zone */
    dateOf(start: number, zone = 'Europe/Paris') {
        const day = new Intl.DateTimeFormat('fr-FR', { timeZone: zone, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(start)
        const hour = new Intl.DateTimeFormat('fr-FR', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(start)
        return `${day} à ${hour}`
    },

    /** "1 234,56 €" */
    euros: (amount: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(amount) || 0),
}
