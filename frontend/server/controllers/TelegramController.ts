import type { H3Event } from 'h3'
/*
 * Webhook of the Telegram bot (public: Telegram calls it, the header carries the secret made from the token):
 *   POST /api/telegram/webhook   one update (a message or a tap on a button), handled by server/helpers/TelegramBot.ts
 * Set by TelegramHelper.ensureWebhook() when a phone is linked from the admin, online only (Telegram needs https).
 */
export default class TelegramController extends Controller {
    static publicActions = ['webhook']

    static routes = {
        webhook: ['POST', '/webhook'],
    }

    async webhook(event: H3Event) {
        if (!TelegramHelper.isWebhookCall(getHeader(event, 'x-telegram-bot-api-secret-token') ?? '')) return ResponseHelper.forbidden(event)
        await TelegramBot.handle(await this.body(event))
        return ResponseHelper.success(event)
    }
}
