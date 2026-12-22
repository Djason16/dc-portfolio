import type { H3Event } from 'h3'
import { GoogleError } from '../helpers/GoogleBusinessHelper'
/*
 * The Google listing that follows the hours and closings of the site (server/helpers/GoogleBusinessHelper.ts), admin only:
 *   GET    /api/google-business             { on (keys on the server), linked, location, locationName, error, reason, syncedAt, redirectUri }
 *   POST   /api/google-business/link        { url } the page of Google where the owner accepts (10 minutes)
 *   GET    /api/google-business/callback    back from Google (?code&state), then to /admin/?google=linked or the code of an error
 *   GET    /api/google-business/locations   { locations: [{ id, name, address }] } the listings of the account
 *   PUT    /api/google-business             { location } the listing to follow, updated at once
 *   POST   /api/google-business/sync        copies the hours and closings now
 *   DELETE /api/google-business/link        Google unlinked
 */
const answer = async () => ({ ...await GoogleBusinessHelper.state(), redirectUri: GoogleBusinessHelper.redirectUri() })

export default class GoogleBusinessController extends Controller {
    static routes = {
        choose: ['PUT', ''], link: ['POST', '/link'], callback: ['GET', '/callback'], locations: ['GET', '/locations'],
        sync: ['POST', '/sync'], unlink: ['DELETE', '/link'],
    }

    // What Google refused, as a text of the admin
    refused(event: H3Event, error: unknown) {
        if (!(error instanceof GoogleError)) throw error
        return ResponseHelper.error(event, error.code, 400, 'VALIDATION_ERROR', { reason: error.reason })
    }

    async getAll(event: H3Event) {
        return ResponseHelper.success(event, { google: await answer() })
    }

    async link(event: H3Event) {
        if (!GoogleBusinessHelper.isConfigured()) return ResponseHelper.validationError(event, 'googleOff')
        return ResponseHelper.success(event, { url: GoogleBusinessHelper.linkStart(event.context.userId) })
    }

    async callback(event: H3Event) {
        const { state, code } = getQuery(event)
        let result = 'linked'
        try {
            await GoogleBusinessHelper.linkFinish(event.context.userId, String(state ?? ''), String(code ?? ''))
        } catch (error) {
            if (!(error instanceof GoogleError)) throw error
            console.error(`Google not linked: ${error.code} ${error.reason}`)
            result = error.code
        }
        return sendRedirect(event, `${useRuntimeConfig().app.baseURL}admin/?google=${result}`)
    }

    async locations(event: H3Event) {
        try {
            return ResponseHelper.success(event, { locations: await GoogleBusinessHelper.locations() })
        } catch (error) {
            return this.refused(event, error)
        }
    }

    async choose(event: H3Event) {
        try {
            const result = await GoogleBusinessHelper.choose(String((await this.body(event)).location ?? ''))
            return ResponseHelper.success(event, { result, google: await answer() })
        } catch (error) {
            return this.refused(event, error)
        }
    }

    async sync(event: H3Event) {
        return ResponseHelper.success(event, { result: await GoogleBusinessHelper.sync(), google: await answer() })
    }

    async unlink(event: H3Event) {
        await GoogleBusinessHelper.unlink()
        return ResponseHelper.success(event, { google: await answer() })
    }
}
