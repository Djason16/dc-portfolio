/*
 * Starting library of particular conditions (utils/contractClauses.ts), used until the admin saves its own
 * (admin > Contract clauses). The parts to fill in are between [square brackets]: the draft warns while one is left.
 */
type Clause = { id: string, title: string, text: string }

export const DEFAULT_CLAUSE_LIBRARY: Record<string, Clause[]> = {
    fr: [
        {
            id: 'ads',
            title: 'Publicité régulière faite par le Prestataire pour le Client',
            text: "Le Prestataire réalise [nombre] publications par mois sur [réseaux : Instagram, Facebook, TikTok, LinkedIn…] pour le compte du Client, pendant [durée] à compter du [date de début]. Chaque publication comprend [un visuel ou une vidéo courte, son texte et ses mots-clés]. Le Client fournit les informations et contenus nécessaires (photos, offres, actualités) au plus tard [nombre] jours avant la date prévue ; à défaut, le Prestataire publie sur un sujet de son choix lié à l'activité du Client, ou la publication est reportée, sans remboursement.\nLe budget des publicités payantes (campagnes sponsorisées) n'est pas inclus, sauf mention au devis : il est réglé directement par le Client à la plateforme concernée. Le Prestataire met en œuvre les moyens convenus mais ne garantit aucun résultat (abonnés, vues, contacts, ventes). Le Client reste responsable de l'exactitude des informations qu'il fournit (prix, offres, promotions).\nChaque partie peut arrêter cette prestation par écrit avec un préavis d'un mois ; le mois commencé reste dû.",
        },
        {
            id: 'adsForProvider',
            title: 'Publicité faite par le Client pour le Prestataire',
            text: "En contrepartie [d'une remise de [montant] € HT / de [pourcentage] % sur le prix, figurant au devis], le Client s'engage à faire la promotion du Prestataire pendant [durée] à compter de la mise en ligne : [nombre] publications par mois sur [réseaux : Instagram, Facebook, TikTok, LinkedIn…] présentant la réalisation, en identifiant le compte du Prestataire ([nom du compte]) et en indiquant son site ; ainsi qu'[un avis client sur la fiche Google du Prestataire / une recommandation écrite], dans les [nombre] jours suivant la livraison. Le Prestataire peut fournir des visuels ou textes prêts à publier ; le Client reste libre de leur formulation, sans dénigrer le Prestataire, et ne publie pas d'avis rédigé par le Prestataire.\nSi le Client ne respecte pas cet engagement et n'y remédie pas dans les 15 jours suivant une relance écrite, la remise accordée devient exigible et est facturée au Client. Les publications restent en ligne au moins [durée] ; le Client peut retirer sa promotion à tout moment, cette remise devenant alors exigible au prorata de la durée restante.",
        },
        {
            id: 'creditLink',
            title: 'Mention du Prestataire sur le site',
            text: "Le site comporte, en bas de chaque page, la mention « Site réalisé par [nom du Prestataire] » avec un lien vers le site du Prestataire, ainsi qu'une mention dans les mentions légales. Le Client s'engage à la conserver pendant toute la durée du contrat [et pendant [durée] après son terme]. [En contrepartie, une remise de [montant] € HT figure au devis ; si la mention est retirée avant ce terme, cette remise devient exigible.]",
        },
        {
            id: 'contentFromClient',
            title: 'Contenus fournis par le Client',
            text: "Le Client fournit les textes, photos, logos et informations nécessaires au plus tard le [date], dans un format exploitable. Tout retard dans cette remise décale d'autant la date de livraison, sans que le Prestataire en soit responsable. Si les contenus ne sont pas fournis dans les [nombre] jours suivant cette date, le Prestataire peut livrer le site avec des contenus provisoires, que le Client remplacera ensuite ; cette livraison ouvre l'échéance du solde. Le Client garantit détenir les droits sur tous les contenus qu'il fournit.",
        },
        {
            id: 'deliveryDate',
            title: 'Délai de livraison',
            text: "La livraison est prévue au plus tard le [date], à condition que le Client fournisse les contenus et valide chaque étape dans les délais convenus. Chaque jour de retard du Client (contenus, validations, accès) décale la date de livraison d'autant. Le Prestataire informe le Client par écrit de tout retard de son fait et de la nouvelle date prévue.",
        },
        {
            id: 'revisions',
            title: 'Corrections incluses',
            text: "Le prix comprend [nombre] séries de corrections sur [la maquette / le site avant mise en ligne / le montage]. Une série regroupe en un seul envoi écrit toutes les demandes du Client. Au-delà, chaque série supplémentaire est facturée [montant] € HT, après accord du Client.",
        },
        {
            id: 'hostingClient',
            title: 'Hébergement et nom de domaine au nom du Client',
            text: "Le nom de domaine [nom de domaine] et l'hébergement sont souscrits au nom et aux frais du Client, qui en reste titulaire et en paie le renouvellement. Le Client donne au Prestataire les accès nécessaires pendant la durée de la prestation. Le Prestataire n'est pas responsable d'une coupure due à un défaut de paiement ou de renouvellement par le Client, ni des pannes de l'hébergeur.",
        },
        {
            id: 'thirdPartyCosts',
            title: 'Outils et abonnements tiers',
            text: "Les licences, extensions, polices, banques d'images, services d'envoi d'e-mails et autres abonnements payants nécessaires au site ([liste]) sont à la charge du Client et souscrits à son nom, sauf mention contraire au devis. Leur évolution (prix, conditions, arrêt du service) ne relève pas du Prestataire ; l'adaptation du site qui en découle fait l'objet d'un devis.",
        },
        {
            id: 'monthlyMaintenance',
            title: "Maintenance au mois après la première année",
            text: "À la fin de la durée du contrat, la maintenance décrite à l'article « Garanties et maintenance » peut continuer au mois, pour [montant] € HT par mois, payable d'avance. Elle se renouvelle chaque mois sans démarche ; chaque partie peut y mettre fin par écrit avec un préavis d'un mois.",
        },
        {
            id: 'training',
            title: 'Prise en main',
            text: "Le Prestataire forme le Client à la mise à jour de son site pendant [durée, par exemple 1 heure], [à distance / sur place], dans les [nombre] jours suivant la mise en ligne, et lui remet un mode d'emploi. Toute formation supplémentaire est facturée [montant] € HT de l'heure.",
        },
        {
            id: 'seoFollowUp',
            title: 'Suivi du référencement',
            text: "Le Prestataire assure chaque mois, pendant [durée], le suivi du référencement du site : [contrôle de l'indexation, de la fiche Google Business Profile, des performances et des mots-clés suivis], avec un court compte rendu. Le positionnement dans les moteurs de recherche et les réponses des outils d'intelligence artificielle dépendant de tiers, le Prestataire ne garantit aucune position, aucun trafic ni aucune citation.",
        },
        {
            id: 'accounts',
            title: 'Accès aux comptes du Client',
            text: "Pour réaliser la prestation, le Client donne au Prestataire l'accès à [comptes : réseaux sociaux, Google Business Profile, hébergement…], de préférence par une invitation en tant qu'utilisateur plutôt que par son mot de passe. Le Prestataire garde ces accès confidentiels et ne les utilise que pour la prestation. À la fin du contrat, le Client retire ces accès ou change ses mots de passe ; le Prestataire n'est plus responsable des comptes après cette date.",
        },
        {
            id: 'personalData',
            title: 'Données personnelles traitées pour le Client',
            text: "Lorsque le site collecte des données personnelles (formulaires, comptes clients, commandes), le Client est responsable du traitement et le Prestataire agit en sous-traitant au sens de l'article 28 du RGPD. Le Prestataire ne traite ces données que pour héberger et maintenir le site, sur instruction du Client, les garde confidentielles, les protège (accès limités, sauvegardes chiffrées), signale au Client toute violation de données dans les meilleurs délais et les supprime ou les restitue à la fin du contrat. Le Client rédige ses propres mentions légales et sa politique de confidentialité.",
        },
        {
            id: 'travel',
            title: 'Déplacements',
            text: "Les interventions sur place dans un rayon de [nombre] km autour de [ville] sont comprises dans le prix. Au-delà, les déplacements sont facturés [montant] € par kilomètre (aller-retour), et les frais de transport, de stationnement ou d'hébergement nécessaires sur justificatif, après accord du Client.",
        },
        {
            id: 'filming',
            title: 'Tournage sur place',
            text: "Le tournage a lieu le [date] à [lieu], pendant [durée]. Le Client obtient les autorisations nécessaires (lieu, personnes filmées, musiques diffusées) et garantit le Prestataire contre toute réclamation à ce sujet. En cas d'annulation par le Client moins de [nombre] jours avant la date, [montant ou pourcentage] du prix du tournage reste dû. Les intempéries ou un cas de force majeure permettent de reporter le tournage à une date convenue ensemble, sans frais.",
        },
        {
            id: 'subcontracting',
            title: 'Sous-traitance',
            text: "Le Prestataire peut confier une partie de la prestation ([par exemple : photos, rédaction, traduction]) à un professionnel de son choix. Il reste seul responsable envers le Client de l'ensemble de la prestation et impose à ce professionnel la même confidentialité.",
        },
    ],
    en: [
        {
            id: 'ads',
            title: 'Regular advertising by the Provider for the Client',
            text: "The Provider publishes [number] posts a month on [networks: Instagram, Facebook, TikTok, LinkedIn…] on behalf of the Client, for [duration] from [start date]. Each post includes [a visual or a short video, its text and keywords]. The Client provides the information and content needed (photos, offers, news) at the latest [number] days before the planned date; otherwise the Provider posts on a subject of their choice related to the Client's business, or the post is postponed, without refund.\nThe budget of paid advertising (sponsored campaigns) is not included unless stated in the quote: the Client pays it directly to the platform. The Provider uses the agreed means but guarantees no result (followers, views, leads, sales). The Client remains responsible for the accuracy of the information provided (prices, offers, promotions).\nEither party may stop this service in writing with one month's notice; the month started remains due.",
        },
        {
            id: 'adsForProvider',
            title: 'Advertising by the Client for the Provider',
            text: "In return for [a discount of [amount] € excl. VAT / of [percentage] % on the price, shown in the quote], the Client undertakes to promote the Provider for [duration] from going live: [number] posts a month on [networks: Instagram, Facebook, TikTok, LinkedIn…] showing the work, tagging the Provider's account ([account name]) and giving their website; and [a customer review on the Provider's Google profile / a written recommendation] within [number] days after delivery. The Provider may supply visuals or texts ready to post; the Client remains free in their wording, without disparaging the Provider, and does not post a review written by the Provider.\nIf the Client does not keep this commitment and does not remedy it within 15 days after a written reminder, the discount granted becomes due and is invoiced to the Client. The posts stay online for at least [duration]; the Client may withdraw their promotion at any time, the discount then becoming due pro rata to the remaining period.",
        },
        {
            id: 'creditLink',
            title: 'Credit to the Provider on the site',
            text: "Each page of the site shows at the bottom the mention \"Website by [Provider's name]\" with a link to the Provider's website, and the legal notice mentions it too. The Client undertakes to keep it for the whole contract period [and for [duration] after its end]. [In return, a discount of [amount] € excl. VAT is shown in the quote; if the credit is removed before that term, this discount becomes due.]",
        },
        {
            id: 'contentFromClient',
            title: 'Content provided by the Client',
            text: "The Client provides the texts, photos, logos and information needed by [date] at the latest, in a usable format. Any delay in providing them postpones the delivery date by the same time, without liability of the Provider. If the content is not provided within [number] days of that date, the Provider may deliver the site with temporary content, which the Client replaces later; this delivery makes the balance due. The Client warrants holding the rights to all content provided.",
        },
        {
            id: 'deliveryDate',
            title: 'Delivery time',
            text: "Delivery is planned by [date] at the latest, provided the Client supplies the content and approves each step within the agreed times. Each day of delay by the Client (content, approvals, access) postpones the delivery date by the same time. The Provider informs the Client in writing of any delay on their side and of the new planned date.",
        },
        {
            id: 'revisions',
            title: 'Included revisions',
            text: "The price includes [number] rounds of revisions on [the design / the site before going live / the edit]. A round gathers all the Client's requests in one written message. Beyond that, each extra round is invoiced [amount] € excl. VAT, after the Client's approval.",
        },
        {
            id: 'hostingClient',
            title: "Hosting and domain name in the Client's name",
            text: "The domain name [domain name] and the hosting are subscribed in the name and at the expense of the Client, who remains their holder and pays their renewal. The Client gives the Provider the access needed for the duration of the service. The Provider is not liable for an outage caused by a missed payment or renewal by the Client, nor for failures of the host.",
        },
        {
            id: 'thirdPartyCosts',
            title: 'Third-party tools and subscriptions',
            text: "The licenses, plugins, fonts, image banks, email services and other paid subscriptions needed by the site ([list]) are paid by the Client and subscribed in their name, unless stated otherwise in the quote. Their changes (price, terms, end of service) are not the Provider's responsibility; adapting the site to them is subject to a quote.",
        },
        {
            id: 'monthlyMaintenance',
            title: 'Monthly maintenance after the first year',
            text: "At the end of the contract period, the maintenance described in the article \"Warranties and maintenance\" may continue monthly, for [amount] € excl. VAT a month, paid in advance. It renews every month without any step; either party may end it in writing with one month's notice.",
        },
        {
            id: 'training',
            title: 'Getting started',
            text: "The Provider trains the Client to update their site for [duration, for example 1 hour], [remotely / on site], within [number] days after going live, and gives them a user guide. Any extra training is invoiced [amount] € excl. VAT an hour.",
        },
        {
            id: 'seoFollowUp',
            title: 'Search ranking follow-up',
            text: "Every month, for [duration], the Provider follows up the search ranking of the site: [indexing, Google Business Profile, performance and tracked keywords], with a short report. As rankings in search engines and answers of artificial intelligence tools depend on third parties, the Provider guarantees no position, traffic or citation.",
        },
        {
            id: 'accounts',
            title: "Access to the Client's accounts",
            text: "To carry out the service, the Client gives the Provider access to [accounts: social networks, Google Business Profile, hosting…], preferably by inviting them as a user rather than sharing a password. The Provider keeps this access confidential and uses it only for the service. At the end of the contract, the Client removes this access or changes their passwords; the Provider is no longer responsible for the accounts after that date.",
        },
        {
            id: 'personalData',
            title: 'Personal data processed for the Client',
            text: "When the site collects personal data (forms, customer accounts, orders), the Client is the controller and the Provider acts as a processor within the meaning of Article 28 of the GDPR. The Provider processes this data only to host and maintain the site, on the Client's instructions, keeps it confidential, protects it (limited access, encrypted backups), notifies the Client of any data breach without undue delay and deletes or returns it at the end of the contract. The Client writes their own legal notice and privacy policy.",
        },
        {
            id: 'travel',
            title: 'Travel',
            text: "On-site work within [number] km of [town] is included in the price. Beyond that, travel is invoiced [amount] € per kilometer (round trip), and the transport, parking or accommodation costs needed on receipt, after the Client's approval.",
        },
        {
            id: 'filming',
            title: 'On-site filming',
            text: "Filming takes place on [date] at [place], for [duration]. The Client obtains the permissions needed (place, people filmed, music played) and holds the Provider harmless against any claim about them. If the Client cancels less than [number] days before the date, [amount or percentage] of the filming price remains due. Bad weather or force majeure allow the filming to be moved to a date agreed together, at no cost.",
        },
        {
            id: 'subcontracting',
            title: 'Subcontracting',
            text: "The Provider may entrust part of the service ([for example: photos, writing, translation]) to a professional of their choice. They remain solely responsible to the Client for the whole service and bind that professional to the same confidentiality.",
        },
    ],
}
