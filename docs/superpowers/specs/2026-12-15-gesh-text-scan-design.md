# GESH STUDIO: scan a long text for key words in a chosen sense

**Why:** the owner writes lyrics and a book. They want to paste a long piece, say what sense they are after
("dark, symbolic words with meaning behind them"), and get the key words *from their own text* that carry
that sense, each with everything the Words tab already does (approved: "yes", 2026-12-15).

**Approaches.**
1. *Online AI picks the words (chosen).* The existing free Gemini/Groq chain reads the text with the chosen
   sense and returns key words found in the text, why each fits, the overall mood and themes. Offline,
   the app still lists the strongest words (repeated, longer, not filler words) and says the sense filter
   needs the online AI.
2. *Offline word lists per sense.* Works without internet but can't judge symbolism or context; rejected
   as the main path (kept only as the plain offline list).
3. *Send every word to the dictionary.* Slow, no sense judgement; rejected.

**Design.**
- Words tab gets a **Word | Text** switch. Text: a big box (up to 5,000 characters, BG or EN) and **Scan**.
- After Scan: "What are you looking for?" chips: Dark & symbolic, Love / pain, Street / raw, Spiritual,
  Hope / rise, Anger, Poetic images, and **Your own…** (free text).
- Result: the text with key words highlighted in orange; a list of the key words with one line on why each
  fits; the text's mood in one line and a few themes. Tapping a key word opens its normal word card (all
  features); "Back to your text" returns.
- The AI may only return words that occur in the text; anything else is dropped (no invented words).
- ☆ saves the whole scan (text, sense, key words) to Saved as "Text"; opening it shows the result again.
- Offline or no key: the strongest words by repetition and length, with a note that the sense filter needs
  the online AI.
- The pasted text is sent only to Google/Groq when the online AI is used (same note as today).

**Left to the builder:** filler-word lists, scoring for the offline list, layout details.
