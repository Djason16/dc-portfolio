import { paymentState } from '~/utils/billing'
import { DocumentsHelper } from './DocumentsHelper'
import { SettingsHelper } from './SettingsHelper'
import { TELEGRAM_EVENTS, TelegramHelper, type TelegramButton, type TelegramEvent } from './TelegramHelper'
/*
 * The commands of the Telegram bot (online only: they come by webhook, TelegramController.ts). Only the linked chats get an answer;
 * anyone else is told the bot is private (a "/start" with a link code being opened links its chat, TelegramHelper.acceptStart).
 *   /aujourdhui   today's appointments          /rdv       the next 5 appointments
 *   /impayes      invoices left to be paid       /devis     quotes waiting for a signature
 *   /alertes      the alerts, switched on / off with a tap (the same as admin > Settings > Telegram)
 *   /admin        a button to the admin          /aide      this list
 */
type Message = { chat: { id: number, type: string }, date: number, text?: string }
type Callback = { id: string, data?: string, message?: { chat: { id: number }, message_id: number } }

const LABELS: Record<TelegramEvent, string> = {
    loginCode: 'Code de connexion', booking: 'Nouvelle réservation', bookingCancel: 'Réservation annulée', lounge: 'Salon visio',
    payment: 'Paiement reçu', autopayFailed: 'Prélèvement refusé', unsigned: 'Devis non signé', withdrawal: 'Rétractation',
    license: 'Licence vendue', support: 'Demande d\'assistance', toolsSync: 'Synchronisation des outils',
}
const MODES: Record<string, string> = { phone: 'téléphone', video: 'visio', meeting: 'sur place' }

const ownerZone = async () => BookingHelper.validZone((await DatabaseHelper.fetchOne('SELECT timezone FROM dc_calendar_settings LIMIT 1'))?.timezone) ?? 'Europe/Paris'
const dayIn = (time: number, zone: string) => new Intl.DateTimeFormat('fr-CA', { timeZone: zone }).format(time)
const hourIn = (time: number, zone: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(time)

const upcoming = async (limit: number) => (await DatabaseHelper.fetchAll(
    `SELECT type_name, mode, start_at, name, phone FROM dc_bookings WHERE status = 'booked' AND end_at >= UTC_TIMESTAMP() ORDER BY start_at LIMIT ${limit}`))
    .map(row => ({ ...row, start: BookingHelper.fromSqlUtc(row.start_at) }))

const line = (b: Record<string, any>, when: string) => `• ${when} · ${b.type_name} (${MODES[b.mode] ?? b.mode})\n   ${b.name}${b.phone ? ` · ${b.phone}` : ''}`

const today = async () => {
    const zone = await ownerZone()
    const day = dayIn(Date.now(), zone)
    const list = (await upcoming(30)).filter(b => dayIn(b.start, zone) === day)
    return list.length ? `Aujourd'hui, ${list.length} rendez-vous\n\n${list.map(b => line(b, hourIn(b.start, zone))).join('\n')}` : 'Aucun rendez-vous aujourd\'hui.'
}

const next = async () => {
    const zone = await ownerZone()
    const list = await upcoming(5)
    return list.length ? `Prochains rendez-vous\n\n${list.map(b => line(b, TelegramHelper.dateOf(b.start, zone))).join('\n')}` : 'Aucun rendez-vous à venir.'
}

const unpaid = async () => {
    const list = (await DocumentsHelper.all()).filter(d => d.type === 'invoice' && d.status === 'final')
        .map(d => ({ d, ...paymentState(d, d.netToPay) })).filter(x => x.remaining > 0)
    if (!list.length) return 'Aucune facture à encaisser.'
    const total = list.reduce((sum, x) => sum + x.remaining, 0)
    const rows = list.map(({ d, remaining, state }) => `• ${d.number} · ${TelegramHelper.euros(remaining)}${state === 'late' ? ' · EN RETARD' : ''}\n   ${d.client?.name || ''}${d.title ? ` · ${d.title}` : ''}`)
    return `À encaisser : ${TelegramHelper.euros(total)} (${list.length} facture${list.length > 1 ? 's' : ''})\n\n${rows.join('\n')}`
}

const quotes = async () => {
    const list = (await DocumentsHelper.all()).filter(d => d.type === 'quote' && paymentState(d, d.netToPay).state === 'final')
    if (!list.length) return 'Aucun devis en attente de signature.'
    return `Devis en attente de signature (${list.length})\n\n${list.map(d => `• ${d.number} · ${TelegramHelper.euros(d.netToPay)}\n   ${d.client?.name || ''}${d.title ? ` · ${d.title}` : ''}`).join('\n')}`
}

// One button per alert, two per row: a tap switches it
const alertButtons = (events: string[]): TelegramButton[][] => {
    const buttons = TELEGRAM_EVENTS.map(event => ({ text: `${events.includes(event) ? '✅' : '⬜'} ${LABELS[event]}`, callback_data: `t:${event}` }))
    return Array.from({ length: Math.ceil(buttons.length / 2) }, (_, i) => buttons.slice(i * 2, i * 2 + 2))
}
const ALERTS_TEXT = 'Alertes reçues ici (l\'e-mail part toujours). Touchez une ligne pour l\'activer ou la couper.'

const HELP = [
    'Commandes',
    '/aujourdhui · rendez-vous du jour',
    '/rdv · prochains rendez-vous',
    '/impayes · factures à encaisser',
    '/devis · devis en attente de signature',
    '/alertes · choisir les alertes',
    '/admin · ouvrir l\'administration',
].join('\n')

const COMMANDS: Record<string, () => Promise<string>> = { aujourdhui: today, rdv: next, impayes: unpaid, devis: quotes }

export const TelegramBot = {
    commands: [
        { command: 'aujourdhui', description: 'Rendez-vous du jour' }, { command: 'rdv', description: 'Prochains rendez-vous' },
        { command: 'impayes', description: 'Factures à encaisser' }, { command: 'devis', description: 'Devis en attente de signature' },
        { command: 'alertes', description: 'Choisir les alertes' }, { command: 'admin', description: 'Ouvrir l\'administration' },
        { command: 'aide', description: 'Liste des commandes' },
    ],

    /** One update sent by Telegram: never throws (the webhook always answers 200, or Telegram sends it again) */
    async handle(update: { message?: Message, callback_query?: Callback }) {
        try {
            const { chats } = await TelegramHelper.state()
            if (update.callback_query) return await this.toggle(update.callback_query, chats)
            const message = update.message
            const text = message?.text?.trim() ?? ''
            if (!message || !text) return
            const chat = String(message.chat.id)
            if (!chats.includes(chat)) {
                if (text.startsWith('/start') && await TelegramHelper.acceptStart(chat, message.chat.type, text, message.date)) return
                if (message.chat.type === 'private') await TelegramHelper.call('sendMessage', { chat_id: chat, text: 'Ce bot est privé : il envoie les alertes du site à son propriétaire.' })
                return
            }
            const command = (text.split(/[\s@]/)[0] ?? '').slice(1).toLowerCase()
            if (command === 'alertes') {
                const { events } = await TelegramHelper.state()
                return await TelegramHelper.call('sendMessage', { chat_id: chat, text: ALERTS_TEXT, reply_markup: { inline_keyboard: alertButtons(events) } })
            }
            const reply = COMMANDS[command] ? await COMMANDS[command]() : command === 'admin' ? 'Administration du site.' : HELP
            await TelegramHelper.send(chat, reply)
        } catch (error) {
            console.error('Telegram update failed:', (error as Error).message)
        }
    },

    /** A tap on an alert button: switched and saved, the buttons redrawn */
    async toggle(query: Callback, chats: string[]) {
        const chat = String(query.message?.chat.id ?? '')
        const event = String(query.data ?? '').replace(/^t:/, '') as TelegramEvent
        if (!chats.includes(chat) || !TELEGRAM_EVENTS.includes(event)) return TelegramHelper.call('answerCallbackQuery', { callback_query_id: query.id })
        const { events } = await TelegramHelper.state()
        const on = !events.includes(event)
        const list = TELEGRAM_EVENTS.filter(e => e === event ? on : events.includes(e))
        await SettingsHelper.save({ telegramEvents: list.length ? list.join(',') : 'none' })
        await TelegramHelper.call('answerCallbackQuery', { callback_query_id: query.id, text: `${LABELS[event]} : ${on ? 'activé' : 'coupé'}` })
        await TelegramHelper.call('editMessageReplyMarkup', { chat_id: chat, message_id: query.message!.message_id, reply_markup: { inline_keyboard: alertButtons(list) } })
    },
}
