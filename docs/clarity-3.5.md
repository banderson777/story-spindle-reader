# Speech clarity in Voice Designer 3.5

> [!WARNING]
> Never use copyrighted, proprietary or private material or imitate a real person. Never clone internet voices, streams, downloads or replays. Only live local recordings of a physically present speaker with documented informed consent for every intended use are eligible for the separate cloning workflow. Stop if rights or consent are uncertain or withdrawn. The independent 3.5 engine accepts no recordings. The [full strict rule](../README.md) applies.

## Start with the words

Open [Voice Designer 3.5](../extension/voice35.html). Choose **Rowan**, **Neural Master**, **Studio Resonance** and **Auto**. Leave the speed at 1.00×. Choose an acoustic treatment and click **Use original example**. Read the rights confirmation before checking it. Render the take and listen at a comfortable volume.

| Acoustic treatment | What changes |
| --- | --- |
| Crystal Clear | Stronger vowel detail and stop releases. Try this first if words sound muffled. |
| Natural Speech | Default for new designs. More moderate articulation and quicker pacing. |
| Audiobook Master | Gentler attacks and slightly slower pacing. Listen to a longer passage to check comfort. |
| Legacy | Uses 3.4 processing for the same voice, base, direction and settings. |

A Resonance base enables reconstruction in Neural and Neural Master. Other bases use Legacy. Older numerical designs retain their original sound on import. To upgrade a copy, enable the new treatment and save it under a new name. Select Auto or Manual to use the 16 phrasing controls. Off bypasses the 3.4 director but still allows 3.5 articulation.

For the exact design in Google Docs, reload Reader 5.5.0 at `chrome://extensions`, reopen the designer from Reader, click **Use in Google Docs**, refresh the document and choose Strict and **My design**. The quick Reader presets use Neural with Natural Resonance. The independent cast exporter presets use Neural with Studio Resonance. A saved design carries its own base and mode. Restart the local Studio server after saving work to load the new files. The 48 kHz direct WAV option requires Studio Resonance or another base supporting native high-rate audio.

## Check intelligibility

1. In [Naturalness Laboratory 4.0](../extension/voice35.html#lab), use an approved short passage of up to 600 characters. Compare all four treatments on the same text. Takes are shuffled and matched to the quietest active level. Score word recognition, listening effort, harshness and naturalness before revealing names.
2. Select **Hidden phrases · transcription**. This uses four different built-in phrases instead of the passage and ignores its pronunciation rules. Play each take through, enter the words you heard and submit. A blank answer counts as all words missed. Reveal after all four answers. The scorecard includes counts and percentages, omitting the typed answers.
3. Word error rate counts omitted, substituted and extra words divided by the reference length. It can exceed 100%. Case and punctuation are ignored apart from internal apostrophes. A single round mixes phrase difficulty with treatment differences. Repeat with fresh phrases and judge long-form comfort separately.
4. Use the clarity monitor to replay flagged sounds. Look for recurring mispronunciations in the pronunciation editor, particularly names and unfamiliar words. With the director active, a rule like `read#2 = R EH D` affects just one occurrence. Passage-specific corrections stay in the designer.

## What changed in the eight phases

1. The source adds an asymmetric pressure impulse to each voiced cycle. The pulse is adjusted for pitch, effort and softness.
2. The vocal tract changes the balance of oral resonances, lip radiation and nasal filtering. Moving resonances distinguish the vowel onsets after labial, dental and velar stops.
3. Vowel targets separate front and back sounds. The renderer extends very short central vowels and distinguishes stressed British vowels in words such as “turn” from reduced vowels.
4. Oral closures attenuate the previous vowel before release. Place-dependent noise, aspiration and a bounded release after waveform repair preserve short consonants.
5. Vowel processing responds to local brightness. Level compensation and attack limits reduce the risk of sharp consonants or excess smoothing.
6. Additional hand-written pronunciations and suffix handling work alongside context and explicit corrections. English spelling rules and regional pronunciations remain approximate.
7. A fixed 3–24–16–1 neural network predicts a numerical closing pulse. [Training code](../tests/train35.py) and [parameters](../extension/weights35.js) are local. It used 13,317 equation-generated points and 2,316 held-out points. The validation error of 0.0034714 measures numerical fit only. No real speakers, recordings, third-party weights, manuscripts, George or Isabella supplied training data. The existing checkpoint controls still apply to the waveform repair model.
8. The laboratory adds two blind tests, listening effort ratings, acoustic warnings and word error scoring. Voice and control preferences remain local. Only use an unsynced folder if files must stay on one device. Check OS and browser sync settings separately.

## Verification and limits

Run `node tests/clarity35.cjs --preview` from the project root for the numerical checks and local comparisons in `.test-output/performance35`. The four Rowan WAVs use Neural Master, Studio Resonance, Auto and the same original passage.

| File | Treatment | 1–3 kHz relative to 100 Hz–1 kHz | 3–8 kHz relative to 100 Hz–1 kHz |
| --- | --- | ---: | ---: |
| Rowan-0.wav | Legacy | −32.8 dB | −74.9 dB |
| Rowan-1.wav | Crystal Clear | −9.5 dB | −29.4 dB |
| Rowan-2.wav | Natural Speech | −12.9 dB | −33.2 dB |
| Rowan-3.wav | Audiobook Master | −11.8 dB | −32.1 dB |

These values compare vowel centres in the 24 kHz rendering path. A larger ratio shows more high-frequency energy and can also indicate harshness. The monitor flagged a quiet consonant in the Audiobook Master example. No listener study has established recognition rates or human-level naturalness. The signal is still produced by a synthetic source and resonator model. The small neural network models one part of that source.

The browser test options are `node tests/neural28.cjs --clarity35 --disk-only`, `node tests/gpu30.cjs --clarity35` and `node tests/neural28.cjs --clarity35 --exports`. The export test needs the registered host, adjacent Studio installation and an isolated synthetic document fixture. The offline browser test checks the scorecard without saving a listener transcript.
