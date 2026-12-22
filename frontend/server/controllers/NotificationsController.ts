import type { H3Event } from 'h3'
/*
 * The e-mails of the site that also come on Telegram (server/helpers/TelegramHelper.ts), admin only:
 *   GET    /api/notifications              { on (bot token on the server), chats (how many phones linked), events, all }
 *   PUT    /api/notifications              { events: ['booking', ...] }
 *   POST   /api/notifications/test         a test message to the linked phones
 *   POST   /api/notifications/link         { url } a one-time link that opens the bot on the phone (10 minutes)
 *   POST   /api/notifications/link/check   { code } -> { linked } once the phone has pressed Start
 *   DELETE /api/notifications/link         no phone linked any more
 * Saved with the settings of the owner (dc_settings: telegramChats, telegramEvents), never shown to the public.
 */
let lastTest = 0

const answer = async () => {
    const { chats, ...state } = await TelegramHelper.state()
    return { ...state, chats: chats.length, all: TELEGRAM_EVENTS }
}

export default class NotificationsController extends Controller {
    static routes = {
        save: ['PUT', ''], test: ['POST', '/test'], link: ['POST', '/link'], linkCheck: ['POST', '/link/check'], unlink: ['DELETE', '/link'],
    }

    async getAll(event: H3Event) {
        return ResponseHelper.success(event, { telegram: await answer() })
    }

    async save(event: H3Event) {
        const events = TelegramHelper.parseEvents((await this.body(event)).events)
        if (!events) return ResponseHelper.validationError(event, 'telegramInvalidEvent')
        await SettingsHelper.save({ telegramEvents: events.length ? events.join(',') : 'none' })
        return ResponseHelper.success(event, { telegram: await answer() })
    }

    async test(event: H3Event) {
        if (!TelegramHelper.isConfigured()) return ResponseHelper.validationError(event, 'telegramOff')
        if (Date.now() - lastTest < 10_000) return ResponseHelper.tooManyRequests(event, 'tooManyAttempts', 10)
        lastTest = Date.now()
        const { sent, errors } = await TelegramHelper.sendTest()
        if (!sent && !errors.length) return ResponseHelper.validationError(event, 'telegramNoPhone')
        return ResponseHelper.success(event, { sent, refused: errors[0] ?? '' })
    }

    async link(event: H3Event) {
        if (!TelegramHelper.isConfigured()) return ResponseHelper.validationError(event, 'telegramOff')
        try {
            return ResponseHelper.success(event, await TelegramHelper.linkStart())
        } catch (error) {
            return ResponseHelper.error(event, 'telegramRefused', 400, 'VALIDATION_ERROR', { reason: (error as Error).message })
        }
    }

    async linkCheck(event: H3Event) {
        const code = String((await this.body(event)).code ?? '')
        try {
            const linked = await TelegramHelper.linkCheck(code)
            return ResponseHelper.success(event, { linked, telegram: await answer() })
        } catch (error) {
            const expired = (error as Error).message === 'expired'
            return ResponseHelper.error(event, expired ? 'telegramLinkExpired' : 'telegramRefused', 400, 'VALIDATION_ERROR', { reason: (error as Error).message })
        }
    }

    async unlink(event: H3Event) {
        await TelegramHelper.unlinkAll()
        return ResponseHelper.success(event, { telegram: await answer() })
    }
}
