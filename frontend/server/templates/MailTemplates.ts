import { addDays, closingText, dayText, isClosedOn } from '~/utils/availability'
import { whatsappNumberOf } from '~/utils/socialNetworks'
import { MailLayout } from './MailLayout'

/*
 * HTML of the emails of the site, sent with MailHelper.send():
 *   MailTemplates.otp({ code, adminName, locale, config })                                       login code
 *   MailTemplates.passwordReset({ userEmail, link, adminName, locale, config })                  forgotten password (link)
 *   MailTemplates.agenda({ timezone, schedule, today, closings, ..., adminName, locale, config, settings })  next 7 days, closings taken out (settings: SettingsHelper.all())
 * Every email uses the same shell, styles and colors (MailLayout.js).
 */

// OTP email — sent to user after successful credential verification
const renderOtpEmail = ({ code, adminName = 'Admin', locale = 'fr', config }: { code: string, adminName?: string, locale?: string, config: Record<string, any> }) => {
    const TEXT = {
        fr: {
            title: 'Code de connexion',
            instruction: 'Ce code expire dans 10 minutes. Ne le partagez pas.',
            codeLabel: 'Code OTP',
            regards: 'À bientôt',
            siteNote: `Envoyé depuis mon site ${config.public.frontendDomain}`
        },
        en: {
            title: 'Login code',
            instruction: 'This code expires in 10 minutes. Do not share it.',
            codeLabel: 'OTP Code',
            regards: 'Cheers',
            siteNote: `Sent from my site ${config.public.frontendDomain}`
        }
    }

    const t = TEXT[locale as keyof typeof TEXT] || TEXT.fr

    return MailLayout.body({
        title: t.title,
        label: t.codeLabel,
        value: code,
        instruction: t.instruction,
        regards: t.regards,
        adminName,
        siteNote: t.siteNote,
        locale
    })
}

// Forgotten password: a link to choose a new password, valid one hour and only once (AuthController.requestPasswordReset)
const renderPasswordResetEmail = ({ userEmail, link, adminName = 'Admin', locale = 'fr', config }: { userEmail: string, link: string, adminName?: string, locale?: string, config: Record<string, any> }) => {
    const TEXT = {
        fr: {
            title: 'Nouveau mot de passe',
            instruction: "Ce lien est valable une heure et ne sert qu'une fois. Tu n'as rien demandé ? Ignore cet e-mail : ton mot de passe ne change pas.",
            userLabel: 'Ton compte',
            button: 'Choisir un mot de passe',
            regards: 'À bientôt',
            siteNote: `Envoyé depuis mon site ${config.public.frontendDomain}`
        },
        en: {
            title: 'New password',
            instruction: "This link is valid for one hour and works only once. You did not ask for it? Ignore this email: your password does not change.",
            userLabel: 'Your account',
            button: 'Choose a password',
            regards: 'Cheers',
            siteNote: `Sent from my site ${config.public.frontendDomain}`
        }
    }

    const t = TEXT[locale as keyof typeof TEXT] || TEXT.fr

    return MailLayout.body({
        title: t.title,
        label: t.userLabel,
        value: userEmail,
        instruction: t.instruction,
        button: { href: link, label: t.button },
        regards: t.regards,
        adminName,
        siteNote: t.siteNote,
        locale
    })
}

// Agenda email — sent to active clients with the schedule of the next 7 days, dated, closed on the days of a closing (frequency may vary, not always Monday)
const renderAgendaEmail = ({ timezone, schedule, today, closings = [], isCurrentlyUnavailable = false, availabilityStatus = 'available', hasOverride = false, message = '', adminName = 'Admin', locale = 'fr', config, settings = {} }: { timezone: string, schedule: Record<string, any>[], today: string, closings?: Record<string, any>[], isCurrentlyUnavailable?: boolean, availabilityStatus?: string, hasOverride?: boolean, message?: string, adminName?: string, locale?: string, config: Record<string, any>, settings?: Record<string, any> }) => {
  const TEXT = {
    fr: {
      title: 'Mon planning de la semaine',
      subtitle: `Fuseau horaire : ${timezone}`,
      // Instruction message — changes depending on the current situation
      // Kept distinct from the banner note above it to avoid repeating the same sentence twice
      instructionAvailable: "Ces horaires peuvent évoluer en cours de semaine, n'hésitez pas à me contacter pour confirmer un rendez-vous.",
      instructionDatedUnavailable: "Pour toute urgence, n'hésitez pas à me laisser un message : je le traiterai en priorité dès mon retour.",
      instructionOverrideUnavailable: "N'hésitez pas à me laisser un message décrivant votre besoin, ça m'aidera à vous répondre plus rapidement.",
      instructionOverrideBusy: "Je reste disponible sur les horaires ci-dessus, mais pensez à me relancer si vous n'avez pas de retour rapidement.",
      regards: 'À bientôt',
      siteNote: `Envoyé depuis mon site ${config.public.frontendDomain}`,
      closed: 'Fermé',
      unavailableIcon: '!',
      busyIcon: '~',
      // Dated unavailability (real absence period, e.g. vacation)
      unavailableTitleDated: "Indisponible cette semaine",
      closingToday: "Aujourd'hui",
      closingUntil: "Jusqu'au {{end}} inclus",
      closingDay: "Le {{day}}",
      closingRange: "Du {{start}} au {{end}} inclus",
      unavailableNoteDated: "Je vous recontacterai dès que possible dès mon retour.",
      // Manual override (point-in-time status only, no dates, no schedule)
      unavailableTitleOverride: "Indisponible pour le moment",
      unavailableNoteOverride: "Je ne suis pas en congés, mais je ne peux pas répondre immédiatement. Je reviens vers vous dès que possible.",
      busyTitle: "Disponibilité réduite pour le moment",
      busyNote: "Je ne suis pas en congés, mais mes délais de réponse peuvent être un peu plus longs que d'habitude."
    },
    en: {
      title: 'My weekly schedule',
      subtitle: `Timezone: ${timezone}`,
      // Instruction message — changes depending on the current situation
      // Kept distinct from the banner note above it to avoid repeating the same sentence twice
      instructionAvailable: 'These hours may change during the week, feel free to reach out to confirm an appointment.',
      instructionDatedUnavailable: "For anything urgent, feel free to leave me a message: I'll prioritize it as soon as I'm back.",
      instructionOverrideUnavailable: "Feel free to leave me a message describing what you need, it'll help me get back to you faster.",
      instructionOverrideBusy: "I'm still available during the hours above, but feel free to follow up if you don't hear back quickly.",
      regards: 'Cheers',
      siteNote: `Sent from my site ${config.public.frontendDomain}`,
      closed: 'Closed',
      unavailableIcon: '!',
      busyIcon: '~',
      // Dated unavailability (real absence period, e.g. vacation)
      unavailableTitleDated: "Unavailable this week",
      closingToday: "Today",
      closingUntil: "Until {{end}} included",
      closingDay: "{{day}}",
      closingRange: "From {{start}} to {{end}} included",
      unavailableNoteDated: "I'll get back to you as soon as I'm back.",
      // Manual override (point-in-time status only, no dates, no schedule)
      unavailableTitleOverride: "Unavailable right now",
      unavailableNoteOverride: "I'm not away, I just can't reply immediately. I'll get back to you as soon as I can.",
      busyTitle: "Limited availability right now",
      busyNote: "I'm not away, but my response times may be a bit longer than usual."
    }
  }

  const t = TEXT[locale as keyof typeof TEXT] || TEXT.fr
  const isBusy = availabilityStatus === 'busy'
  const hasDatedUnavailability = isClosedOn(closings, today)

  // Builds today's date label — e.g. "Samedi 22 août 2026" / "Saturday, August 22, 2026"
  const localeCode = locale === 'en' ? 'en-US' : 'fr-FR'
  const todayLabel = new Intl.DateTimeFormat(localeCode, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timezone
  }).format(new Date())
  const todayLabelCapitalized = todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1)

  // Resolves the instruction text based on the current situation
  let instruction = t.instructionAvailable
  if (isCurrentlyUnavailable && hasOverride) instruction = t.instructionOverrideUnavailable
  else if (isCurrentlyUnavailable && hasDatedUnavailability) instruction = t.instructionDatedUnavailable
  else if (isBusy) instruction = t.instructionOverrideBusy

  // Builds the rows of the next 7 days, today first: each with its date, closed on the days of a closing
  const scheduleRows = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i)
    const day = isClosedOn(closings, date) ? null : schedule?.[new Date(`${date}T12:00:00Z`).getUTCDay()]
    const label = dayText(date, locale)
    return `
      <tr>
        <td class="schedule-day">${label.charAt(0).toUpperCase() + label.slice(1)}</td>
        <td class="${day ? 'schedule-hours' : 'schedule-closed'}">${day ? `${day.start} - ${day.end}` : t.closed}</td>
      </tr>`
  }).join('')

  // The schedule is only hidden for a real "unavailable" status (override or dated absence).
  // "busy" still shows the schedule — you're not away, just slower to respond, so the hours remain useful.
  const hideSchedule = isCurrentlyUnavailable
  const scheduleTable = hideSchedule ? '' : `
    <table role="presentation" class="schedule-table" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-bottom:${MailLayout.theme.spacing};">
      ${scheduleRows}
    </table>`

  // Builds the "busy" banner — manual override, status only, no dates. Schedule stays visible below it.
  const busyBlock = isBusy ? `
    <div class="unavailable-banner" style="background:#211d13;border-left-color:#e5b94c;">
      <div class="unavailable-icon" style="background:#e5b94c;color:#111417;">${t.busyIcon}</div>
      <p class="unavailable-title" style="color:#f3d27a;">${t.busyTitle}</p>
      <p class="unavailable-note">${t.busyNote}</p>
    </div>` : ''

  // Dates of the closings, one line each
  const closingDates = closings.map(closing => {
    const { key, values } = closingText(closing, today, locale)
    const text = Object.entries(values).reduce((line, [name, value]) => line.replace(`{{${name}}}`, value), String(t[key as keyof typeof t]))
    return `<p class="unavailable-dates">${text}</p>`
  }).join('')

  // Builds unavailability banner — two distinct cases depending on whether it's a dated absence or a status override
  let unavailabilityBlock = ''
  if (isCurrentlyUnavailable && hasOverride) {
    // Override-driven unavailability: status only, no dates, no schedule shown
    unavailabilityBlock = `
    <div class="unavailable-banner">
      <div class="unavailable-icon">${t.unavailableIcon}</div>
      <p class="unavailable-title">${t.unavailableTitleOverride}</p>
      <p class="unavailable-note">${t.unavailableNoteOverride}</p>
    </div>`
  } else if (isCurrentlyUnavailable && hasDatedUnavailability) {
    // Dated absence (vacation, etc.) — show the actual date ranges
    unavailabilityBlock = `
    <div class="unavailable-banner">
      <div class="unavailable-icon">${t.unavailableIcon}</div>
      <p class="unavailable-title">${t.unavailableTitleDated}</p>
      ${closingDates}
      <p class="unavailable-note">${t.unavailableNoteDated}</p>
    </div>`
  }

  // Signature line — email and phone/WhatsApp appended subtly under the name, like a classic email signature
  const contactEmail = settings.email
  const contactPhone = settings.phone
  // The number of the WhatsApp link of admin > My info, else the phone
  const whatsappNumber = whatsappNumberOf(settings.socialLinks) || (contactPhone || '').replace(/[^\d+]/g, '')

  const signatureContactLine = (contactEmail || contactPhone) ? `
        <p style="font-size:0.8rem;color:${MailLayout.theme.colorTextSiteNote};margin-top:0.25rem;">
          ${contactEmail ? `<a href="mailto:${contactEmail}" style="color:${MailLayout.theme.colorTextSiteNote};">${contactEmail}</a>` : ''}
          ${contactEmail && contactPhone ? ' · ' : ''}
          ${contactPhone ? `<a href="tel:${contactPhone.replace(/\s+/g, '')}" style="color:${MailLayout.theme.colorTextSiteNote};">${contactPhone}</a>` : ''}
          ${whatsappNumber ? ` · <a href="https://wa.me/${whatsappNumber}" style="color:${MailLayout.theme.colorTextSiteNote};">WhatsApp</a>` : ''}
        </p>` : ''

  return MailLayout.shell({
    title: t.title,
    locale,
    body: `
      <div class="email-header">
        <p class="eyebrow">${todayLabelCapitalized}</p>
        <h1>${t.title}</h1>
        <div class="divider"></div>
      </div>
      <p style="font-size:1.05rem;color:${MailLayout.theme.colorTextFooter};margin-bottom:${MailLayout.theme.spacing};">${t.subtitle}</p>
      ${message ? `<p class="instruction" style="margin-bottom:${MailLayout.theme.spacing};">${message}</p>` : ''}
      ${unavailabilityBlock}
      ${busyBlock}
      ${scheduleTable}
      <p class="instruction">${instruction}</p>
      <div class="footer">
        <p style="font-size:0.9rem;margin-bottom:0.25rem;">${t.regards},<br/><strong style="font-size:0.95rem;color:${MailLayout.theme.colorTextPrimary};">${adminName}</strong></p>
        ${signatureContactLine}
        <p style="margin-top:0.75rem;" class="site-note">${t.siteNote}</p>
      </div>
    `
  })
}

export const MailTemplates = {
    otp: renderOtpEmail,
    passwordReset: renderPasswordResetEmail,
    agenda: renderAgendaEmail,
}
