# Project rules
- Phrase corrections are in-place data updates keyed by card ID; preserve study history and saved queues.
- Keep an explicit learned-word segmentation fixture and lexical-compound audit in `scripts/phrase-audit`; character membership alone cannot validate Mandarin vocabulary.
- Audit scripts run locally only and must not be imported into the application runtime.
- Record separately learned senses and pronunciations in the local phrase audit; identical Hanzi can represent different learned vocabulary uses.
- Keep reviewed phrase glosses and syntax in a browser-safe data module keyed by card ID and exact Hanzi; never import audit scripts at runtime or display explanations for changed text.
- Phrase cards on both sides use content-driven height and document scrolling; fixed-height nested scrollers hide longer text on mobile.
- Keep reviewed numeral units with explicit learned components in the local phrase audit, separate from learned vocabulary; composed numbers must not authorize new lexical compounds.
- Retire consolidated phrase rows with cards.is_active rather than deleting or rewriting them; fresh decks use active cards, while existing queues retain all original IDs, order, index and score.
- Record every vocabulary card in a local coverage ledger with explicit token spans, reviewed numeral components or bound-component witnesses; keep radical cards in their own coverage class so substrings never silently count as independently practiced words.- Scene phrase cards (category `cena`/`cartão solto`) store one dialogue line per `\n` with speaker labels; render with `whitespace-pre-line` and strip labels before TTS. Source and checker: `scripts/phrase-audit/scenes.json` + `check-scenes.py`.
