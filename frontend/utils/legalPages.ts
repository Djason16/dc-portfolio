import { withTrailingSlash } from '@/utils/pathHelpers'

/*
 * The five legal pages, in the order of their tabs (LegalLayout). key: name of the page (plugins/translations)
 */
export const LEGAL_PAGES = [
    { key: 'legal', to: withTrailingSlash('/legal') },
    { key: 'terms', to: withTrailingSlash('/terms') },
    { key: 'privacy', to: withTrailingSlash('/privacy') },
    { key: 'refundPolicy', to: withTrailingSlash('/refund-policy') },
    { key: 'withdrawal', to: withTrailingSlash('/withdrawal') },
]
