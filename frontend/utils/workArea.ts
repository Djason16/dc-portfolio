/*
 * Where I work, said from the area of the site (worked out from the address, admin > My info): never a place written by hand.
 *   workArea('Île-de-France, France', 'fr')   { region: 'Île-de-France', where: 'en Île-de-France et partout en France', whereStart: 'En Île-de-France...' }
 *   workArea('Hauts-de-France, France', 'fr') where: 'dans les Hauts-de-France et partout en France'
 *   workArea('', 'fr')                        region: 'France', where: 'partout en France'
 * Values of the texts {{region}}, {{where}} and {{whereStart}} (FAQ of the home page, zone page and their SEO).
 */

// French regions that are not said with « en » (en Île-de-France, en Normandie...)
const IN_REGION: Record<string, string> = {
    'Hauts-de-France': 'dans les Hauts-de-France',
    'Pays de la Loire': 'dans les Pays de la Loire',
    'Grand Est': 'dans le Grand Est',
    'La Réunion': 'à La Réunion',
    'Mayotte': 'à Mayotte',
}

// Region of a French area ("Île-de-France, France"), '' when it is unknown or abroad
export const regionOf = (area: string | undefined) => {
    const [region = '', country = ''] = String(area ?? '').split(',').map(part => part.trim())
    return country === 'France' ? region : ''
}

export const workArea = (area: string | undefined, language: string) => {
    const region = regionOf(area)
    const everywhere = language === 'en' ? 'all over France' : 'partout en France'
    const where = !region ? everywhere
        : language === 'en' ? `in ${region} and ${everywhere}` : `${IN_REGION[region] ?? `en ${region}`} et ${everywhere}`
    return { region: region || 'France', where, whereStart: where.charAt(0).toUpperCase() + where.slice(1) }
}
