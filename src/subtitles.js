const bubbleTextElement = document.querySelector('.bubble>p')

/**
 * Colleague visits (Head.js): a short distraction, not a monologue. One is picked at random per visit.
 * Keep each story to 2–3 short lines. The last line gets a question tag ("… hein ?") and you must nod (Space):
 * end it with "." or "!", not "?". Add `nod: true` to a line to ask for the nod there instead.
 */
export const colleagueStories = [
	[
		{ text: 'Cette année, gîte “authentique” à la campagne. Authentiquement sale.' },
		{ text: 'Pas de Wi-Fi, trois chaînes, et il a plu tous les jours.' },
		{ text: 'J’ai jamais été aussi content de retrouver mon bureau.' },
	],
	[
		{ text: 'J’ai mis toute ma prime dans le {crypto}. Ma femme est pas au courant.' },
		{ text: ['Là je suis à −99,7 %, mais je vends JAMAIS.', 'Lundi x12, mardi −98 %. C’est la volatilité.'] },
	],
	[
		{ text: 'Le fondateur du {crypto} fait des lives à 4h du mat’ depuis {place}.' },
		{ text: 'Très inspirant. J’ai mis mes tickets resto dedans.' },
	],
	[
		{ text: 'CrossFit à jeun, 5h du mat’, depuis trois semaines.' },
		{ text: ['{coach} dit que c’est la faiblesse qui quitte le corps.', 'Mon coach dit que la douleur, c’est la faiblesse qui part.'] },
		{ text: 'Là, elle quitte surtout mon genou gauche.' },
	],
	[
		{ text: 'Ma montre dit que je suis en burn-out depuis mardi.' },
		{ text: 'Du coup, je l’ai mise en mode avion.' },
	],
	[
		{ text: 'La machine à café fait des cappuccinos, maintenant.' },
		{ text: 'Enfin, de l’eau tiède avec de la mousse. Mais c’est le geste.' },
	],
	[
		{ text: 'Au séminaire à {place}, on a fait six heures d’atelier “lâcher-prise”.' },
		{ text: 'J’ai lâché prise vers midi. Sur le buffet.' },
	],
	[
		{ text: 'Mon fils de 8 ans a lancé sa startup. Il lève en série A.' },
		{ text: 'Moi, à son âge, je savais même pas ce qu’était un KPI.' },
	],
	[
		{ text: 'J’ai demandé un jour de télétravail au N+1.' },
		{ text: 'Il m’a proposé de venir le samedi à la place.' },
	],
	[
		{ text: 'J’ai posté sur LinkedIn que j’avais pleuré en réunion.' },
		{ text: '4 000 likes. Je vais pleurer plus souvent.' },
	],
]

/** Question tags he adds to a line when he wants you to nod */
export const colleagueQuestionTags = ['… hein ?', '… tu vois ?', '… t’aurais fait quoi, toi ?', '… c’est fou, non ?', '… tu suis ?']

/** What he says when you miss a nod / leave vexed, and your nod reply */
export const colleagueReactions = {
	nod: ['Ah ouais… grave.', 'Mmh mmh.', 'Carrément.', 'Non, sérieux ?', 'Ah ouais, la loose.'],
	missed: ['Tu m’écoutes pas, là ?!', 'Allô ? Je te parle !', 'Je reprends, hein…'],
	vexed: 'Bon. Je vais en parler au N+1.',
}

/**
 * What the N+1 says when he fires you (daily K€ goal missed). One is picked at random.
 * Placeholders: {earned} = K€ earned today, {goal} = today's goal, {day} = day number.
 */
export const bossLines = [
	'{earned} K€ ?! L’objectif c’était {goal}. Tu manques cruellement d’assertivité.',
	'On avait dit {goal} K€. Toi, tu ramènes {earned}. Passe aux RH, ils t’attendent.',
	'Jour {day}, et seulement {earned} K€ ? Ton badge. Maintenant.',
	'{earned} K€ ? Chez KP Investment, on ne fait pas de bénévolat. Dehors.',
	'Tu sais combien coûte ton siège ? Plus que {earned} K€. Prends tes affaires.',
]

/**
 * End-of-day "évaluation de performance" on the JOUR N panel (Main._startDay). Two are picked at random.
 * Placeholders (yesterday): {complete} {fail} {miss} {earned} K€, completed tasks {phone} {fan} {computer} {head},
 * and ready-made words {listening} {perCoffee} {improvements} {alignment}. Vocabulary words work too.
 */
export const dayReviewLines = [
	'Synergies créées : {complete}',
	'Clients accompagnés vers la sortie : {phone}',
	'Serveurs sauvés : {fan} (dont 0 par conviction)',
	['Mails lus : 0 %', 'Mails lus en diagonale : {computer}'],
	'Opportunités de croissance manquées : {miss}',
	'Écoute active du collègue : {listening}',
	'Courbes optimisées : {computer}',
	'K€ par pause café : {perCoffee}',
	'Axes d’amélioration identifiés : {improvements}',
	'Niveau d’alignement stratégique : {alignment}',
	'Exposition au {crypto} : maîtrisée (non)',
]

/**
 * Phone call dialogue (SubtitlesManager). Each node: `text` (string or list of variants), then
 * `next` (the next line, after a short read time) or `success` / `error` (QTE). `where: bubbleTextElement` = the client speaks (bubble).
 * One `{client}`, `{crypto}`… is picked per call and kept for every line of it.
 */
export default {
	client: {
		where: bubbleTextElement,
		text: [
			'Bonjour, je veux faire fructifier mon argent, même si je suis bien conscient des dangers potentiels.',
			'Bonjour, c’est {client}. J’ai {amount} qui dorment, je veux les réveiller.',
			'Allô ? Mon beau-frère a fait x10 sur le {crypto}. Je veux la même chose, en mieux.',
		],
		success: 'clientSuccess',
		error: 'clientError',
	},
	clientSuccess: {
		text: [
			'Effectivement, mais laissez-moi vous dire, le ciel est littéralement la limite en matière de rendement à long terme.',
			'Excellente intuition. Le {crypto} vient de faire +400 %, et ce n’est que l’échauffement.',
			'Vous êtes au bon endroit : chez KP Investment, le risque est une opportunité qui s’ignore.',
		],
		next: 'clientSuccess2',
	},
	clientSuccess2: {
		where: bubbleTextElement,
		text: [
			'Je comprends, mais je ne suis pas vraiment dans l’optique d’attendre l’éternité pour récolter les fruits.',
			'D’accord, mais je peux récupérer {amount} quand je veux, hein ?',
			'Et si ça baisse ? Ma femme ne sait pas que j’appelle.',
		],
		success: 'clientSuccess3',
		error: 'clientError',
	},
	clientSuccess3: {
		text: [
			'Ah, mais certaines opportunités peuvent littéralement transformer votre portefeuille du jour au lendemain.',
			'Baisser ? Le {crypto} ne baisse pas, il prend son élan.',
			'Bien sûr. Disons que la liquidité est un état d’esprit.',
		],
		next: 'clientSuccess4',
	},
	clientSuccess4: {
		where: bubbleTextElement,
		text: ['Fascinant. Quels leviers stratégiques proposez-vous ?', 'Bon, j’y mets tout. Où est-ce que je signe ?', 'Vous parlez bien, vous. On y va.'],
	},
	clientError: {
		text: [
			'Pourquoi ne pas commencer par investir dans toi-même avant d’appeler un conseiller ?',
			'Écoutez {client}, je sens que vous n’êtes pas prêt pour le {crypto}. Au revoir.',
			'Désolé, notre ticket d’entrée est un peu au-dessus de {amount}.',
		],
	},
}
