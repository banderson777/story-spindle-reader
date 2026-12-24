# Story Spindle Voice Designer 2.7 · Natural Speech & Expression

Reader 4.7.0 · Local Studio · 23 December 2026

[Open Natural 2.7](../extension/natural.html) · [Hear a seven-second comparison](natural-2.7-demo.wav) · [Open Classic 2.6](../extension/independent.html)

The preview starts with Reed asking “Can you hear the river?” in Classic, then Natural. Fern says “I thought YOU were gone” twice, first with relief and a sigh, then surprise. All four takes were synthesized locally without recordings or third-party models. The voices still sound electronic.

## First session

1. Open **extension/natural.html** in Chrome for standalone use. For integration, go to `chrome://extensions`, reload Story Spindle Reader and refresh existing Docs tabs. Open **Options → Independent 2.7 & Naturalness Laboratory**. If Studio is running, save active work and restart its local server. Refresh Studio and follow the same link from Designer or the cast editor.
2. Pick Reed, Fern, Flint or Wren and choose **Use original example**. Confirm your text rights. Select **Generate speech**, then **Play**. Try moving the emphasis from “I THOUGHT you were gone” to “I thought YOU were gone”. The phrase labels show the primary emotion and the word selected for focus for up to 24 phrases.
3. Leave the primary emotion on Auto for local punctuation, word and dialogue-tag rules. To direct it yourself, try primary Fear, secondary Relief and a 35% blend. The engine uses 65% Fear and 35% Relief. At 100% only the secondary mood contributes. If the style sounds too strong, reduce Emotional depth or raise Emotional restraint.
4. Open **Advanced naturalness** and **Breathing & expression cues**. Try changing one setting at a time. Changes clear the take. Editing the text or pronunciation also clears input approval. For unfamiliar words, check the pronunciation preview and enter overrides such as `river = R IH V ER`. Uppercase short acronyms may be spelled out. Spell out numbers or symbols when accuracy matters.
5. Listen, approve the intended use, then save the WAV and source report. They share a filename suffix and PCM checksum. The source report includes control values and direction, omits the original passage and records whether custom rules were used. Save pronunciation rules separately if needed. The independent practice set still creates 12 original examples with their own settings and timings.

**Save design** stores 40 integer controls, a preset name, direction, pronunciation region and effect settings. **Load numerical design** accepts 2.6 and 2.7 JSON. Importing 2.6 retains the original 24 controls and fills the additional settings with defaults. Use Classic to reproduce the earlier engine. Classic does not read 2.7 files.

**Use in Google Docs** appears in the installed extension. It replaces the current Reader design in local extension storage. Refresh the tab, place the cursor, press **Alt+R** and confirm the text rights under **Strict**. Reader also offers Classic and 2.7 presets. Its speed is independent. The editor’s passage, pronunciation rules and listening history stay out of the Reader profile. Reader synthesizes one passage at a time, which limits cross-sentence context. Studio opens this workspace separately. Use the exported WAV to bring a performance into a production.

## Eight parts of the engine

| Part | Implementation and scope |
| --- | --- |
| 1. Vocal tract | The filtered source follows continuous jaw, tongue, lip, oral and nasal resonance targets. Airflow and pressure vary through phrases. These are mathematical approximations of speech anatomy. |
| 2. Vocal folds | Variable opening and closing times, cycle-to-cycle pitch and amplitude changes, breath noise and alternate-cycle roughness shape the sound. The variations repeat for the same inputs. |
| 3. Connected speech | Joined sounds, reduced unstressed words and optional consonant changes vary with precision and conversational style. Southern British and American options apply a small set of English pronunciation rules. They do not reproduce a specific speaker or full dialect. |
| 4. Rhythm and intonation | Phrase boundaries, stressed syllables, punctuation, uppercase emphasis and question contours affect pitch, timing and energy. |
| 5. Emotional performance | Auto or choose Neutral, Relief, Anger, Surprise, Sadness, Suspicion, Affection, Fear, Sarcasm, Joy or Whisper. Auto can miss subtext and irony. Use the two selectors to override it. |
| 6. Subtle expression | The ten cue rows control inhalation, exhalation, sighs, breath catches, suppressed laughter, voice breaks, whisper, tremor, hesitation and fatigue. Strength changes the amount. Frequency sets how often eligible phrases or words receive the effect. Zero disables that cue. For a clear test, choose Joy with laugh strength 60 and frequency 100, or Relief with sigh strength 80 and frequency 100. |
| 7. Preference learning | Tune performs a numerical search around the current settings. A choice can update a rolling average of 16 numbers per original voice. No neural network or voice imitation is involved. |
| 8. Naturalness Laboratory | Randomized blind playback, optional personal scores, timing and signal checks, and a separate licensed listening benchmark. |

### The 16 advanced sliders

| Control | What changes as you raise it |
| --- | --- |
| Natural variation | More variation between words and vocal cycles |
| Vocal fluidity | Less separation and more overlap between sounds |
| Harmonic richness | Greater low-frequency body and changes in the source pulse |
| Pitch movement | Wider pitch contours |
| Micro-expression | More pitch detail at consonant and vowel transitions |
| Breath presence | Louder synthesized breath cues |
| Vocal stability | Steadier cycles and less jitter |
| Conversational style | Faster delivery and more reductions or linked consonants |
| Emotional depth | Stronger emotional direction |
| Dramatic timing | Longer final vowels and pauses |
| Articulation precision | More distinct consonants and less reduction |
| Vocal intimacy | Softer, airier delivery |
| Hesitation | Greater potential for extra pauses |
| Vocal fatigue | Increasing changes in pace, pitch, air and vibration |
| Emotional restraint | More subdued emotional delivery |
| Rhythmic variation | Wider variations in word and pause duration |

## Listening and learning

Use the same approved passage, up to 600 characters, for one independent round. Choose **Prepare blind test** and listen to each lettered take in full. Rate the selected take if you like. A rating of 5 is most favourable. Listen on the same device at a comfortable volume. Loudness may differ. A round ends when you edit the passage or design, start another round or leave the page.

- **Tune my design** compares the current settings with two variations. Successive rounds explore expression, connected speech, texture and timing. Choose **Use this take** to apply one candidate to the editor. Generate it again to review and export.
- **My design + four original presets** compares your voice against the factory settings under the same direction. A factory default and an unchanged design may sound identical.
- **My design vs. Classic 2.6** uses the same 24 base controls for the Classic version.
- **George & Isabella benchmark** opens a separate licensed page. Enter the same original text manually, up to 300 characters, and optionally load a numerical design. Confirm the licence limitations. The two verified stock voices join the four independent voices. This requires the installed extension or loopback Studio. No stock output is used to optimise the independent voices.

**Reveal voices** shows the shuffled order and independent diagnostics. **Save scorecard** exports your optional ratings for clarity, naturalness, smoothness, pitch variation, emotional fit, breathing, rhythm and comfort. The report omits the passage and audio. The independent metrics cover pace, duration, clipping, abrupt jumps, estimated pronunciations, pauses and activity. Pitch range and breath counts come from the 2.7 performance plan. The two stock takes have listening scores only. Scores are personal judgements, with no automated claim of professional or human quality.

**Remember my chosen tuning** is off initially. Enable it before using a favourite in Tune. The first selection saves the 16 values. Each further saved choice blends 35% of the new settings with 65% of the saved values. Only these numbers and a count persist per preset in browser local storage. **Apply preferences** recalls them. **Forget this preset** deletes the saved entry. Reset separately to restore factory controls. Memory is scoped to the browser profile and page origin, so Studio, Chrome extension and direct disk sessions can differ. Use saved design files to move settings. No preference learning occurs in the licensed benchmark.

## Rights and privacy

> **WARNING — Never clone a human voice from the internet.** Do not use downloaded audio, files, calls, streams, replays, virtual inputs, voice impressions, audiobooks or remote speakers as human cloning sources. The separate legacy cloning tool requires a physically present, informed person, live local microphone capture and explicit documented consent for recording, cloning, transformation, storage and each intended use. Stop if permission is withdrawn or uncertain. Do not clone anyone where personal data is prohibited.

Do not supply copyrighted, proprietary, confidential or third-party personal material, scripts, recordings or performances. Use original unprotected input. No impersonation or false endorsement. Neither the independent designer nor its benchmark takes recordings. Strict has no speech model loader, external service or native synthesis bridge. The benchmark can use only the local licensed bridge for George and Isabella and verifies the reviewed files. Stock audio remains in memory for playback. The benchmark has no learning or audio export controls.

The [v2.6 source register and input policy](independent-2.6.md) and [Kokoro credits](kokoro-credits.md) still apply. The pinned register version remains 2.6.0 because the reviewed files and sources are unchanged. The application and independent report identify v2.7. A file match cannot establish performer consent. Use Strict if you require complete independence from third-party training material. The older Designer and casting workflows remain separate and can use other models.

All speech generation is local. Google Docs, cloud-synced folders, backup tools and other browser extensions have separate privacy settings. Use a non-synced folder for local-only exports. No new speech dataset or voice model is required.

## Local validation

Run `node tests/speech27.cjs` for voice controls, direction, cue and numerical validation tests. With local Playwright Chromium, the registered helper and adjacent Studio available, `node tests/natural27.cjs` exercises the browser, a simulated Docs editor and a temporary local Studio session. The listening-test automation checks operation and data separation. It cannot judge subjective acting quality.
