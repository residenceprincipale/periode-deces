const bubbleTextElement = document.querySelector('.bubble>p')

/**
 * Colleague monologues (Head.js). One is picked at random per visit.
 * Every `tasks.head.nodEveryLines` lines he adds a question tag ("… hein ?") and you must nod (Space).
 * Add `nod: true` to a line to force a nod on it. Keep lines short: they're typed while you work.
 */
export const colleagueStories = [
	[
		{ text: 'Eh ben tu sais, cette année, on est partis à la campagne, histoire de changer d’air.' },
		{ text: 'J’étais pas super motivé, mais c’était la seule option qui rentrait dans le budget.' },
		{ text: ['On a pris la route un vendredi. Forcément, trois heures de bouchons.', 'On est partis un vendredi à 17h. Évidemment, quatre heures de bouchons.'] },
		{ text: 'J’avais choisi un gîte “authentique”… Bah c’était surtout authentiquement sale !' },
		{ text: 'La literie, laisse tomber. Un lit d’hôpital. Mal au dos direct.' },
		{ text: 'Il a plu tous les jours. On a regardé une télé cathodique avec trois chaînes.' },
		{ text: 'Et pas de Wi-Fi ! T’imagines ? Coupés du monde, comme des bêtes.' },
		{ text: 'J’ai même chopé une indigestion avec un magret de canard suspect.' },
		{ text: 'On est rentrés deux jours plus tôt… et là, panne de voiture.' },
		{ text: 'Honnêtement, je me suis jamais autant réjoui de retrouver mon bureau.' },
	],
	[
		{ text: 'Dis, t’as entendu parler du {crypto} ? C’est une crypto, mais éthique.' },
		{ text: 'J’ai mis toute la prime de fin d’année dedans. Ma femme est pas au courant.' },
		{ text: 'Le mec qui l’a lancée, il fait des lives à 4h du mat’ depuis {place}. Très inspirant.' },
		{ text: 'Lundi c’était x12. Mardi c’était −98 %. Mais c’est normal, c’est la volatilité.' },
		{ text: 'Il faut juste avoir des “mains de diamant”, tu vois le concept ?' },
		{ text: 'Là je suis à −99,7 %, mais je vends pas. Je vends JAMAIS.' },
		{ text: 'Si ça remonte, je démissionne. Si ça remonte pas… bah je reste, du coup.' },
		{ text: ['Bon, tu me prêtes 20 balles pour la cantine ?', 'Du coup, tu peux m’avancer le café ? Juste celui-là.'] },
	],
	[
		{ text: 'Depuis trois semaines je fais du CrossFit à jeun, 5h du mat’.' },
		{ text: 'Et le soir, jeûne intermittent. Enfin, surtout du jeûne, l’intermittent je l’ai pas compris.' },
		{ text: ['Mon coach dit que la douleur, c’est juste la faiblesse qui quitte le corps.', '{coach} dit que la douleur, c’est juste la faiblesse qui quitte le corps.'] },
		{ text: 'Là, la faiblesse elle quitte surtout mon genou gauche.' },
		{ text: 'J’ai acheté une montre qui compte mes pas, mon sommeil et mon stress.' },
		{ text: 'Elle dit que je suis en burn-out depuis mardi. Je l’ai mise en mode avion.' },
		{ text: 'Le pire, c’est que j’ai pris deux kilos. Du muscle, sûrement.' },
		{ text: 'Bref. Tu veux un shaker protéiné ? Goût brownie. Il est un peu tourné.' },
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
