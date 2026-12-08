# Writing guide (content / game writers)

All player-facing text is **French**, ironic corporate jargon, short. Edit these files, save, and Vite reloads the game.

| What | File | Export |
|---|---|---|
| Phone calls (client dialogue + QTE branches) | `src/subtitles.js` | `default` |
| Colleague stories, his "hein ?" tags and reactions | `src/subtitles.js` | `colleagueStories`, `colleagueQuestionTags`, `colleagueReactions` |
| What the boss says when he fires you | `src/subtitles.js` | `bossLines` |
| End-of-day "Évaluation de performance" | `src/subtitles.js` | `dayReviewLines` |
| Emails (GMAIL) | `src/mails.js` | `default` |
| Pop-up ads on the computer | `src/ads.js` | `default` (`title`, `text`, `cta`) |
| Words for `{placeholders}` | `src/vocabulary.js` | `default` |

## Variants

Anywhere a text is expected you can write **a list instead of a string**: one is picked at random each time.

```js
text: 'Bonjour, je veux investir.'                       // always the same
text: ['Bonjour, je veux investir.', 'Allô ? C’est pour un placement.'] // one of the two
```

## Placeholders

`{name}` is replaced by a word from `src/vocabulary.js` (`{crypto}`, `{stock}`, `{client}`, `{colleague}`, `{place}`, `{amount}`, `{coach}`). Add a new list there to create a new placeholder.

The word is picked **once per call / email / colleague visit** and reused for every line of it, so `{client}` stays the same person during a whole call.

Some texts also get game values: boss lines `{earned}`, `{goal}`, `{day}`; day review `{complete}`, `{miss}`, `{phone}`… (see the comment above each export). An unknown placeholder stays visible as `{typo}` in game, so mistakes are easy to spot.

## Length

- Subtitles: one or two lines (~110 characters max).
- Emails: the window is ~230 px wide; body ≈ 4 short lines, replies ≈ 35 characters.
- Each email needs exactly one reply with `correct: true`.
