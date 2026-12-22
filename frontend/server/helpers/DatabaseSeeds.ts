import { DatabaseHelper } from '../utils/DatabaseHelper'
import { BOOKING_SEEDS } from './BookingSchema'
import { LICENSE_SEEDS } from './LicenseSchema'
import { CITY_SEEDS } from './CitySchema'

// Default rows of DatabaseSchema.ts, inserted only when their table is empty
export const SEEDS = {
    dc_services: async () => {
        const services = [
            { name: 'Video Editing (VFX)', description: 'Video editing with special effects for individuals.' },
            { name: 'Custom Web Development', description: 'Web development with maintenance included.' },
            { name: 'IT Repair & Consulting', description: 'Computer repair with technical advice.' },
            { name: 'Corporate Mission', description: 'Custom mission for companies or freelancers, includes date, duration, hours, quantity, unit price.' },
        ]
        for (const s of services)
            await DatabaseHelper.insert('INSERT INTO dc_services (id, name, description) VALUES (?, ?, ?)', [DatabaseHelper.newId(), s.name, s.description])
    },
    dc_interest_rates: async () => {
        const rates = [
            // Professionals (B2B)
            { rate: 0.0667, type: 'professional', validFrom: '2026-01-01', validUntil: '2026-06-30' },
            { rate: 0.0665, type: 'professional', validFrom: '2025-07-01', validUntil: '2025-12-31' },
            // Individuals (B2C)
            { rate: 0.0354, type: 'individual', validFrom: '2026-01-01', validUntil: '2026-06-30' },
            { rate: 0.0368, type: 'individual', validFrom: '2025-07-01', validUntil: '2025-12-31' },
        ]
        for (const r of rates)
            await DatabaseHelper.insert('INSERT INTO dc_interest_rates (id, rate, type, valid_from, valid_until) VALUES (?, ?, ?, ?, ?)',
                [DatabaseHelper.newId(), r.rate, r.type, r.validFrom, r.validUntil])
    },
    dc_calendar_settings: async () => {
        // Monday to Friday, 09:00 - 18:00
        const schedule = Object.fromEntries([1, 2, 3, 4, 5].map(day => [day, { start: '09:00', end: '18:00' }]))
        await DatabaseHelper.insert('INSERT INTO dc_calendar_settings (id, timezone, schedule) VALUES (?, ?, ?)',
            [DatabaseHelper.newId(), 'Europe/London', JSON.stringify(schedule)])
    },
    dc_unavailability: () => DatabaseHelper.insert('INSERT INTO dc_unavailability (id, start_date, end_date) VALUES (?, ?, ?)',
        [DatabaseHelper.newId(), '2099-01-10', '2099-01-20']),
    dc_availability_override: () => DatabaseHelper.insert('INSERT INTO dc_availability_override (id, enabled, status) VALUES (?, ?, ?)',
        [DatabaseHelper.newId(), 0, 'unavailable']),
    ...BOOKING_SEEDS,
    ...LICENSE_SEEDS,
    ...CITY_SEEDS,
}
