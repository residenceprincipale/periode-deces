/**
 * Words that `{placeholders}` in any player-facing text are filled with (see docs/WRITING.md).
 * One word is picked per conversation/email/story and kept for all its lines,
 * so `{client}` is the same person from the first line to the last.
 */
export default {
	crypto: ['$PIGEON', '$KPCOIN', '$DOGEMAX', '$SYNERGY', '$MOONZ', '$NFTEUR', '$BAGUETTE'],
	stock: ['KP Holding', 'Synergix', 'DisruptCorp', 'Agile & Fils', 'BlockChain Bâtiment', 'Pivot Industries'],
	client: ['M. Dupont', 'Mme Lefèvre', 'M. Garnier', 'Mme Bonnet', 'M. Morel', 'Mme Roussel'],
	colleague: ['Kévin', 'Jean-Eudes', 'Bastien', 'Clothilde', 'Maxence'],
	place: ['Dubaï', 'Ibiza', 'Mykonos', 'Courchevel', 'Saint-Trop’'],
	amount: ['3 000 €', '12 000 €', 'mon PEL', 'l’héritage de mamie', 'mes économies', 'la cagnotte du mariage'],
	coach: ['mon coach', 'mon mentor LinkedIn', 'un mec sur TikTok', 'mon gourou'],
}
