/**
 * Pop-up ads on the computer screen (Computer/Ads.js). One is picked at random each time.
 * `title` = window bar, `text` = the pitch, `cta` = the fake button. Variants and `{placeholders}`
 * work like everywhere else (docs/WRITING.md). Keep it tiny: the pop-up is ~120 px wide.
 * Clicking the ad itself (not ✕) opens another one. Of course.
 */
export default [
	{ title: 'FÉLICITATIONS !!!', text: 'Vous êtes le 1 000 000e visiteur !', cta: 'Réclamer mon iPhone 4' },
	{
		title: 'Formation trader',
		text: ['Devenez rentier en 3 jours avec {coach}.', 'Quittez votre job (comme lui).'],
		cta: 'Je veux être libre',
	},
	{ title: '{crypto} 🚀', text: '+9 000 % garanti. Placez {amount} maintenant.', cta: 'Investir' },
	{ title: 'ALERTE SÉCURITÉ', text: 'Votre PC contient 37 virus. Et un stagiaire.', cta: 'Nettoyer' },
	{ title: 'Mutuelle KP', text: 'Le burn-out remboursé à 5 %. Hors franchise.', cta: 'Souscrire' },
	{ title: 'Webinaire offert', text: ['Le leadership par la peur.', 'Dormir 3 h et performer.'], cta: 'S’inscrire' },
	{ title: 'Séjour à {place}', text: 'Team building : 4 jours de hackathon au soleil.', cta: 'Réserver' },
	{ title: 'Rencontres CEO', text: 'Des business angels célibataires près de chez vous.', cta: 'Pitcher' },
	{ title: 'Vous avez gagné', text: 'Un entretien annuel anticipé !', cta: 'Accepter' },
	{ title: 'NFT exclusif', text: 'Un JPEG de votre N+1. Édition limitée à 1.', cta: 'Minter' },
]
