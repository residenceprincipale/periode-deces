/**
 * Emails for the GMAIL computer activity (Computer/activities/Mail.js). One is picked at random.
 * Each has exactly one `correct` reply: the one a perfectly aligned employee would send.
 * Any text can be a list of variants and use `{placeholders}` (docs/WRITING.md); one word per email.
 * Keep it short: the mail window is ~230 px wide (about 4 short lines of body).
 */
export default [
	{
		from: 'Ton N+1',
		subject: 'Re: Re: Re: Point rapide',
		body: ['Tu peux passer 5 min dans mon bureau ? C’est rien de grave. Enfin, si.', 'Passe me voir quand tu peux. Maintenant, par exemple.'],
		replies: [
			{ text: 'Avec plaisir ! 🙂', correct: true },
			{ text: 'C’est pour mon licenciement ?' },
			{ text: 'Je suis en télétravail mental.' },
		],
	},
	{
		from: 'RH Bien-être',
		subject: 'Enquête bonheur (obligatoire)',
		body: 'De 1 à 10, êtes-vous épanoui ? Toute note sous 9 sera discutée en entretien individuel.',
		replies: [
			{ text: '4, honnêtement.' },
			{ text: '10. Voire 11.', correct: true },
			{ text: 'Je préfère ne pas répondre.' },
		],
	},
	{
		from: ['service-client@kp-lnvest.biz', 'rh-primes@kpinvestment.co'],
		subject: ['URGENT : votre prime est bloquée', 'Action requise : prime {crypto}'],
		body: 'Votre prime de 3 000 000 K€ (en {crypto}) est en attente. Confirmez votre mot de passe pour la débloquer.',
		replies: [
			{ text: 'Voici mon mot de passe : 1234' },
			{ text: 'Je transfère à toute la boîte.' },
			{ text: 'Signaler comme phishing', correct: true },
		],
	},
	{
		from: 'Client ({client})',
		subject: ['Mes économies ???', 'Re: {crypto}', 'Plainte (encore)'],
		body: ['J’ai tout placé sur vos conseils. Il me reste 3 €. Vous m’expliquez ?', 'Le {crypto} vaut 0,0001 €. Vous m’aviez dit « fusée ».'],
		replies: [
			{ text: 'C’est une correction saine du marché.', correct: true },
			{ text: 'Oups.' },
			{ text: 'Qui êtes-vous ?' },
		],
	},
	{
		from: 'Le CEO',
		subject: ['Séminaire à {place} 🌴'],
		body: 'Toute l’équipe est invitée à {place} ! Participation : 2 400 € par personne, retenus sur salaire.',
		replies: [
			{ text: 'C’est pas à la boîte de payer ?' },
			{ text: 'Je serai malade ce jour-là.' },
			{ text: 'Quelle chance ! Je réserve.', correct: true },
		],
	},
	{
		from: '{colleague} (Compta)',
		subject: 'QUI A VOLÉ MON YAOURT',
		body: 'Frigo, étagère 2, mon nom était écrit dessus. Je sais que c’est quelqu’un de ce plateau.',
		replies: [
			{ text: 'Répondre à tous : c’est pas moi !' },
			{ text: 'Ignorer.', correct: true },
			{ text: 'Il était périmé de toute façon.' },
		],
	},
	{
		from: 'Ton N+1',
		subject: 'Dimanche ?',
		body: 'Petite question : t’es dispo dimanche pour un brainstorming ? Rien d’obligatoire, hein.',
		replies: [
			{ text: 'Bien sûr, j’adore les dimanches !', correct: true },
			{ text: 'Non.' },
			{ text: 'C’est payé ?' },
		],
	},
]
