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
		{ text: 'On a pris la route un vendredi. Forcément, trois heures de bouchons.' },
		{ text: 'J’avais choisi un gîte “authentique”… Bah c’était surtout authentiquement sale !' },
		{ text: 'La literie, laisse tomber. Un lit d’hôpital. Mal au dos direct.' },
		{ text: 'Il a plu tous les jours. On a regardé une télé cathodique avec trois chaînes.' },
		{ text: 'Et pas de Wi-Fi ! T’imagines ? Coupés du monde, comme des bêtes.' },
		{ text: 'J’ai même chopé une indigestion avec un magret de canard suspect.' },
		{ text: 'On est rentrés deux jours plus tôt… et là, panne de voiture.' },
		{ text: 'Honnêtement, je me suis jamais autant réjoui de retrouver mon bureau.' },
	],
	[
		{ text: 'Dis, t’as entendu parler du $PIGEON ? C’est une crypto, mais éthique.' },
		{ text: 'J’ai mis toute la prime de fin d’année dedans. Ma femme est pas au courant.' },
		{ text: 'Le mec qui l’a lancée, il fait des lives à 4h du mat’ depuis Dubaï. Très inspirant.' },
		{ text: 'Lundi c’était x12. Mardi c’était −98 %. Mais c’est normal, c’est la volatilité.' },
		{ text: 'Il faut juste avoir des “mains de diamant”, tu vois le concept ?' },
		{ text: 'Là je suis à −99,7 %, mais je vends pas. Je vends JAMAIS.' },
		{ text: 'Si ça remonte, je démissionne. Si ça remonte pas… bah je reste, du coup.' },
		{ text: 'Bon, tu me prêtes 20 balles pour la cantine ?' },
	],
	[
		{ text: 'Depuis trois semaines je fais du CrossFit à jeun, 5h du mat’.' },
		{ text: 'Et le soir, jeûne intermittent. Enfin, surtout du jeûne, l’intermittent je l’ai pas compris.' },
		{ text: 'Mon coach dit que la douleur, c’est juste la faiblesse qui quitte le corps.' },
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
 * `s` = yesterday's stats: { complete, fail, miss, earned, phone, fan, computer, head } (counts of completed tasks per type).
 */
export const dayReviewLines = [
	(s) => `Synergies créées : ${s.complete}`,
	(s) => `Clients accompagnés vers la sortie : ${s.phone}`,
	(s) => `Serveurs sauvés : ${s.fan} (dont 0 par conviction)`,
	() => 'Mails lus : 0 %',
	(s) => `Opportunités de croissance manquées : ${s.miss}`,
	(s) => `Écoute active du collègue : ${s.head ? 'exemplaire' : 'à challenger'}`,
	(s) => `Courbes optimisées : ${s.computer}`,
	(s) => `K€ par pause café : ${Math.round(s.earned / 3)}`,
	(s) => `Axes d’amélioration identifiés : ${s.miss + s.fail}`,
	(s) => `Niveau d’alignement stratégique : ${s.miss ? 'perfectible' : 'disruptif'}`,
]

export default {
	client: {
		where: bubbleTextElement,
		text: 'Bonjour, je veux faire fructifier mon argent, même si je suis bien conscient des dangers potentiels.',
		success: 'clientSuccess',
		error: 'clientError',
	},
	clientSuccess: {
		text: 'Effectivement, mais laissez-moi vous dire, le ciel est littéralement la limite en matière de rendement à long terme.',
		next: 'clientSuccess2',
	},
	clientSuccess2: {
		where: bubbleTextElement,
		text: 'Je comprends, mais je ne suis pas vraiment dans l’optique d’attendre l’éternité pour récolter les fruits.',
		success: 'clientSuccess3',
		error: 'clientError',
	},
	clientSuccess3: {
		text: 'Ah, mais certaines opportunités peuvent littéralement transformer votre portefeuille du jour au lendemain.',
		next: 'clientSuccess4',
	},
	clientSuccess4: {
		where: bubbleTextElement,
		text: 'Fascinant. Quels leviers stratégiques proposez-vous ?',
	},
	clientError: {
		text: 'Pourquoi ne pas commencer par investir dans toi-même avant d’appeler un conseiller ?',
	},
}
