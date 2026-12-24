# Independent Natural Voice · Voice Designer 2.9

Reader 4.9.0 for Windows

[Open the designer](../extension/voice29.html) · [Naturalness Laboratory 2.0](../extension/voice29.html#lab) · [Chapter and audio export](neural-2.8.md#export-from-google-docs)

> **Strict source warning**
> Never use copyrighted, proprietary, confidential or third-party personal material. Never clone a human voice obtained from the internet. The independent designer has no microphone or recording input. In the separate cloning tool, only a physically present speaker recorded live on this computer with explicit documented permission for every use is eligible. No replays, calls, remote sources, virtual audio devices or impersonation. Stop if rights or consent are uncertain or withdrawn. If processing personal information is prohibited, do not record anyone.

## Try it in two minutes

1. Reload **Story Spindle Reader** in `chrome://extensions`, check for **4.9.0** and refresh open Google Docs tabs. Save open work before restarting local Studio so it can serve the new files.
2. In Reader options or the Studio voice workspace, open **Independent Natural Voice 2.9**. The local HTML page also works directly in Chrome for offline design and WAV downloads.
3. Pick **Rowan** or **Elowen**, leave pronunciation on **Preset**, then choose **Use original example**. Review the text, confirm the source and press **Generate speech**. The first take trains the controllers locally. Press **Play**.
4. Compare a gentle and a tense reading. Try **Relief** and **Fear** on the same words. For automatic changes, try “I was afraid, but finally we are safe.” With **Auto**, look for the emotion changes under the waveform. UPPERCASE directs emphasis. The pronunciation editor takes precedence over pronunciation rules.
5. Open **Voice and articulation** on the left. Double-click a slider to restore its preset value. **Reset** restores the voice and default direction. **Save design** stores the controls, preset, direction and training pass count. Speed and pronunciation overrides stay in the editor. A saved design contains no words from your passage, recordings or model weights.
6. In the installed extension, **Use in Google Docs** saves the design in this Chrome profile. Refresh Docs, press **Alt+R**, choose **Strict** and **My design**, then confirm the source. You can also select any preset directly from Reader.
7. Use **Cast & MP3 export** for independent dialogue in Chrome or Studio. Select a 2.9 voice for the narrator or any role, or import a numerical design. Use **Selected chapters · one file** for a range such as `1-3, 6`. Check the numbered list and choose a local folder. The export page keeps the earlier default for pasted text. Studio and the Chrome extension have separate local settings. Use the same design file in each.

## Original presets

| Voice | Starting character | Preset pronunciation |
| --- | --- | --- |
| Rowan | Warm, mature narrator | Southern British |
| Elowen | Gentle storyteller | Southern British |
| Sterling | Deep and assured | General |
| Marlowe | Composed and resonant | General |
| Finn | Quick and bright | Irish-inspired |
| Mae | Relaxed and warm | Irish-inspired |
| Hudson | Conversational | American |
| Adelaide | Bright and lively | Australian-inspired |

Reed, Fern, Flint and Wren remain available. Regional controls use a small set of authored pronunciation and rhythm rules. They cannot reproduce every local dialect. The synthetic voices may sound electronic or mispronounce unfamiliar words.

## What changes the sound

| Stage | Behaviour and controls |
| --- | --- |
| 1. Vocal tract | **Throat openness**, **Vocal tract length**, **Jaw mobility**, **Tongue mobility**, **Lip rounding** and **Chest resonance depth** move resonance targets, change their response rate and adjust lower frequencies. These are acoustic approximations. |
| 2. Vocal folds | **Vocal fold closure**, **Vocal onset**, **Vocal fold elasticity**, **Air pressure** and **Vocal effort** shape the pressure response, pulse and start of a phrase. Try reducing onset and closure for a gentler entrance. |
| 3. Articulation | **Articulation blending** anticipates adjacent sounds. **Vowel reduction** shortens weaker syllables and can soften function words. Lower it for clear instructions. |
| 4. Rhythm | **Syllable elasticity** adjusts stress timing. Contrast words and punctuation help guide focus and pauses. |
| 5. Emotion | **Emotional transition** sets how quickly pitch, air and effort follow cues. **Emotional vulnerability** affects breath, tremor and hesitation. Auto uses local word and phrase rules. It can miss subtext. Explicit direction overrides automatic mood choices. |
| 6. Neural control | The 2.8 network steers phrasing. A second network predicts join strength, damping, drive, duration and pitch corrections. **Neural refinement** at zero bypasses both networks while retaining 2.9 synthesis. Select the earlier engine for its original sound. |
| 7. Preferences | Three-way tuning uses optional ratings and pairwise choices to adjust the 16 new controls. Each voice, primary emotion and purpose has separate local preferences. |
| 8. Laboratory | Shuffled listening tests, active-level matching, independent diagnostic measurements, blind ratings and downloadable scorecards support repeatable comparisons. |

## Compare with 2.8

Pick an original voice shared by both engines for the closest comparison. Use a short original passage, up to 600 characters. Under **Naturalness Laboratory 2.0**, choose **My design vs. Neural 2.8**. Listen to both takes in full and rate naturalness, clarity, emotional authenticity and comfort before revealing either version. The two versions share the original 52 settings. New regional presets use the closest available earlier pronunciation for the older engine.

The lab attenuates louder takes to match active speech RMS during independent playback. Exported audio keeps its original level. **Reveal voices** freezes a copy of the blind scores. The scorecard also includes any later edits. Blank ratings remain unrated. Try several passages in different moods. A lower numerical prediction error cannot establish a listener preference.

For personal tuning, choose **Tune my design**, then narration, children's storytelling, drama, comedy, suspense, romance, documentary or a numbered character. **Remember my chosen tuning** is optional. After listening to all three, select a take and click **Use this take**. Further rounds vary expression, articulation, resonance and vocal effort. **Apply preferences** restores a saved tuning. **Forget this preference** removes the active combination. Only numeric settings, preference weights and a count are stored for that combination. The separate George and Isabella benchmark remains listening-only with learning disabled.

## Interpret the review

- Pitch and stress come from the speech plan. Pitch steps use semitones between adjacent vowels. Vowel join change compares short windows on either side of those joins. A dash means there was no qualifying join.
- Duration spread measures the relative variation of sound lengths. Low/high energy and edge ratio describe the signal's frequency balance. Breath counts, emotional transitions and guessed words identify places to review.
- The critic cannot certify intelligibility, emotion, speaker resemblance, listener comfort or rights. Use the scorecard for listener judgements.

## Training and source records

The inherited 16 → 18 → 6 network uses 2,560 original plans with 8,192 training and 2,048 validation examples. The 16 → 24 → 5 network uses 1,152 additional plans with 5,760 training and 1,152 validation examples. Its seed is 290513. Both hold out their last four original exercises. Synthetic parameter targets are authored equations. Neither network trains on user passages, recordings, internet data, stock voices or externally trained weights.

Open **Training and provenance** to train four more passes, roll back or clear this version's checkpoints. The browser saves pass counts and rebuilds weights on demand. **Save training report** includes each recipe, seed, pass count, training and validation checksums, parameter checksums and validation error. **Save source report** includes the rendered PCM checksum and controller provenance when active. Checksums document reproducibility within a runtime. They cannot prove consent or copyright clearance.

The independent editor blocks network connections. Google Docs itself is online. Studio serves files and handles export over loopback. Choose a non-synced local destination for private output. Chrome and Studio do not change cloud sync settings. Standard, Full Cast and older cloning tools retain their separate source policies.

## Local verification

- `node tests/engine29.cjs` checks presets, controls, timing, prior designs, rejected inputs, cue changes and deterministic training.
- `node tests/neural28.cjs --voice29` uses local Playwright Chromium, the registered Windows helper, a synthetic Docs fixture and an adjacent Studio checkout. It checks the extension, disk page, loopback Studio, benchmark isolation and chapter exports. Omit the flag to exercise v2.8.
- `python -B tests/output28.py` checks the five local output formats with FFmpeg and FFprobe.
