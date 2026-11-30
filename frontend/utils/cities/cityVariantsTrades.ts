import type { CityWords } from './cityText'
import { capitalize } from './cityText'

/*
 * Wordings of the part of a city page about the two other trades of the owner: audiovisual post-production and IT support.
 * Only what the services of the home page and the contracts say. One wording picked per city (cityPage.ts).
 * Meetings: 'near' and 'base' = on site or at a distance; 'far' and 'paris' = at a distance first.
 */
type Wording = (w: CityWords) => string
type Mode = 'near' | 'far' | 'paris' | 'base'

export const TRADES_TITLE: Wording[] = [
    (w) => `Vidéo et informatique ${w.at}`,
    () => `Au-delà du site : la vidéo et l'informatique`,
    (w) => `Mes deux autres métiers ${w.at}`,
    () => `Trois métiers, un seul interlocuteur`,
]

export const TRADES: Wording[] = [
    (w) => `Le web n'est qu'une partie de mon travail : pour les entreprises et les particuliers ${w.of}, je m'occupe aussi de post-production vidéo et de réparation informatique.`,
    (w) => `Un film de présentation à monter, un ordinateur à remettre d'aplomb ? ${capitalize(w.at)}, vous pouvez me confier l'un ou l'autre, avec ou sans projet de site.`,
    (w) => `Site, images et matériel avancent souvent ensemble. Je réunis les trois : c'est plus simple pour vous ${w.at}, et chaque demande a son devis détaillé.`,
    (w) => `Je suis aussi monteur, spécialiste des effets visuels et réparateur informatique. Voici ce que cela change pour vous ${w.at}.`,
]

export const VIDEO_TITLE = ['Post-production vidéo', 'Montage et effets visuels', 'Vidéo et VFX']

export const VIDEO: Wording[] = [
    () => `Montage de vos rushes, effets visuels, compositing, étalonnage et mixage : une vidéo claire et soignée, du premier plan à l'export.`,
    (w) => `Présentation d'entreprise, événement ou publicité ${w.at} : je monte vos images, j'y ajoute effets et animations, puis je règle les couleurs et le son.`,
    () => `Vous avez les images, je construis le film : rythme, effets visuels intégrés, correction des couleurs et habillage sonore, sur la base d'un brief validé ensemble.`,
    (w) => `Tout se fait à partir de vos fichiers, sans vous déplacer depuis ${w.name} : une version de prévisualisation à valider, puis le rendu final en haute définition.`,
]

export const REPAIR_TITLE = ['Réparation informatique', 'Assistance informatique', 'Dépannage et conseil informatique']

const REPAIR_NEAR: Wording[] = [
    (w) => `Panne, lenteur, composant à changer : j'interviens ${w.at} ou à distance, pour les particuliers comme pour les professionnels, avec un rapport d'intervention.`,
    (w) => `Diagnostic, remplacement de pièces, nettoyage et mises à jour : votre ordinateur ${w.at} repart, et l'intervention décrite est garantie 90 jours.`,
    (w) => `Pour un commerce, un bureau ou un foyer ${w.of} : réparation, optimisation, entretien régulier et conseil pour choisir du matériel adapté à votre budget.`,
]

const REPAIR_FAR: Wording[] = [
    (w) => `Lenteurs, réglages, mises à jour, choix de matériel : depuis ${w.name}, une bonne partie de l'assistance se fait à distance, pour les particuliers et les professionnels.`,
    () => `Optimisation du système, conseil sur le matériel et les logiciels, entretien régulier : je vous aide à distance, et l'on voit ensemble si une intervention sur place s'impose.`,
    (w) => `Un ordinateur lent ou un équipement à choisir ${w.at} ? Je fais le point avec vous à distance et je vous dis franchement ce qui vaut la peine d'être réparé.`,
]

export const repairOf = (mode: Mode) => mode === 'near' || mode === 'base' ? REPAIR_NEAR : REPAIR_FAR
