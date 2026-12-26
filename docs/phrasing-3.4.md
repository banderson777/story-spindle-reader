# Voice Designer 3.4 · Context-Aware Speech & Natural Phrasing

[Open the designer](../extension/voice34.html) · [Naturalness Laboratory 3.4](../extension/voice34.html#lab) · [Previous version](resonance-3.3.md)

> **Strict rule. Never clone human voices from the internet.** Do not use copyrighted, proprietary, private or unauthorized material, voices or recordings. The independent director accepts no recording or external training material. In the separate cloning workflow, only record an informed, physically present speaker live on this computer with documented consent for every intended use. No downloads, streams, calls, virtual inputs, replays, impersonation or bystanders. Stop if consent or rights are uncertain or withdrawn. If personal data is prohibited, do not record or clone anyone.

## Try Rowan

1. Open the designer. To use it with Google Docs, reload Story Spindle Reader **5.4.0** at `chrome://extensions` and refresh your document. Save any Studio work and restart its local server to pick up the new files.
2. Start with **Rowan**, **Neural Master**, **Studio Resonance** and **Auto**. Neural also works. Smooth, Natural and Studio Resonance enable all 132 controls. Older treatments retain their original controls. The new page starts in Neural with Natural Resonance for quicker auditions.
3. Choose **Use original example**, confirm the input rights, generate and listen. Try “Who borrowed the blue coat? Nell borrowed the blue coat.” Change the question to “What colour was the coat?” The emphasis should move from *Nell* to *blue*. The performance plan shows the cues and selected words for up to 24 phrases.
4. Try “I read it yesterday. I will read it tomorrow. The wind is cold. Wind the clock.” In **Pronunciation editor**, select a word and edit its sound codes. For example, `read#2 = R EH D` changes the second occurrence to sound like “red”. Numbering follows the normalized English tokens in the current passage, including spoken labels. `read = R IY D` applies everywhere unless a numbered rule overrides it. Check your rules after editing the passage. The preview shows base pronunciations before regional and connected speech changes.
5. Use **Manual** to retain contextual pronunciation and 3.4 timing while disabling inferred answer emphasis and scene subtext. The earlier automatic phrase cues still work. A selected primary emotion takes precedence. **Off** restores 3.3 behaviour. Older designs open with Off. Numbered corrections work with the director active on a Resonance treatment.
6. Choose **Use in Google Docs** from the extension and select **My design** in Strict mode after refreshing Docs. Alternatively, select the Rowan 3.4 shortcut. **Save design** creates a numerical JSON file for Studio export. Neither method saves the text or pronunciation rules. Chapter auditions use global rules only. Direct export supports all twelve presets, character assignments and chapter ranges such as `1-3, 6`. Use the output folder control to choose an unsynced location.

## How the eight stages work

| Stage | Behaviour |
| --- | --- |
| Contextual pronunciation | Local English patterns handle read, wind, close, lead, tear, record, present, bow, live, refuse and minute. Verb and noun stress can differ. Ambiguous or unsupported uses may still need correction. |
| Meaning and focus | A pending question guides answer stress. Contrast words provide additional cues. Uppercase words such as BLUE override automatic emphasis. |
| Connected speech | Weak words can shorten or reduce to a neutral vowel. Pitch and articulatory transitions meet at word boundaries, with separate consonant timing. |
| Rhythm and breath | Syllable counts and conjunctions guide thought breaks. An unfinished phrase, hesitation, focus or change of mood alters lengths and pauses. |
| Emotional continuity | Auto uses text cues, intent, relationship, short-term speaker memory and the most recent question. Try “The villain returned. You came back.” and “The storm is over. You came back.” A blank line in the short passage starts a fresh scene. |
| Vocal performance | Bounded changes to pitch, timing, energy, air and tremor operate before 3.3 waveform synthesis. The same controls and initial context reproduce a take. |
| Local training | A compact neural controller learns performance adjustments from fixed, original dialogue exercises. It contains no recording, pretrained third-party model or voice identity. |
| Listening tests | The laboratory shuffles level-matched takes and compares the same preset, treatment, passage, speed and shared controls with the director enabled and disabled. |

For labelled dialogue use one short name followed by a colon per line. The short editor reads labels aloud. In **Cast** export, recognised labels identify roles and are omitted from the spoken text. Short directions such as `Nell (whispered): You came back.` can direct Auto. Cast keeps a separate history per speaker and shares question context across 3.4 turns. Explicit scene and chapter headings reset this history. Plain cursor reading uses a single voice unless you use a cast workflow. The engine relies on English rules and short memories. It can misinterpret sarcasm, an ambiguous speaker or a scene change. Review the performance.

### Sixteen new controls

| Group | Controls |
| --- | --- |
| Articulation | Connected speech, vowel reduction, consonant linking, syllable elasticity |
| Timing | Rhythmic variation, thoughtful pauses, hesitation, breath phrasing |
| Meaning | Semantic emphasis, emotional continuity, emotional restraint, subtext intensity |
| Delivery | Vocal vulnerability, dramatic anticipation, conversational intimacy, performance spontaneity |

Double-click to reset a slider. **Tune my design** varies groups of four. Optional preference memory saves numerical settings, weights and a count separately by voice, primary emotion and purpose. **Forget this preference** removes the selected entry.

### Compare before deciding

In **Naturalness Laboratory 3.4**, use the two-way blind test with up to 600 characters. Remove numbered corrections first so both versions receive compatible rules. Rate pronunciation, word emphasis, rhythm, emotional authenticity, naturalness and listening comfort before revealing the names. Scores show the difference for dimensions rated on both takes. Repeat on unfamiliar lines and use the chapter audition to check fatigue. The previous five-way test remains available. The separate licensed listening page does not supply training signals or benchmark recordings to the independent controller.

## Training and verification

The fixed 14 → 24 → 5 controller uses 16 authored dialogue scenarios with different endings, focus, emotional states and word lengths. Training used 15,552 word examples. Three whole scenarios comprising 3,402 examples were held out. Root mean square error against numerical targets was 0.011446, compared with 0.342492 for a constant predictor. These figures measure fit to authored targets. They cannot predict listener preference or human realism. The browser training buttons still operate the earlier waveform repair stage.

- `python -B tests/train34.py` rebuilds the 3.4 controller locally using NumPy and replaces the small weights file after numerical validation. There are no external data arguments. The training report includes the parameter digest, seed and validation split.
- `node tests/phrasing34.cjs --preview` verifies the model, input restrictions, pronunciation, phrase focus, emotional continuity, slider effects and bypass compatibility. It renders Rowan first and checks all twelve voices. Two original high-rate Rowan samples are written under the ignored `.test-output/performance34` directory.
- `node tests/gpu30.cjs --phrasing34` tests WebGPU or fallback and the four synthesis modes. `node tests/neural28.cjs --phrasing34 --exports` uses an intercepted synthetic Docs fixture, the registered native host and the adjacent loopback Studio server. These tests require the configured local Playwright installation. Omit `--exports` for the extended browser suite.
- The 3.2 and 3.3 training reports retain their historical source digests. Their regression tests check the historical and updated planner versions separately. No old model was retrained.

All independent inference runs on this device. Studio uses a local loopback connection for exports. The designer makes no speech service requests. Google Docs, Chrome profile management and synced folders such as OneDrive have their own data handling. Use an unsynced local folder for private output. Input checks cannot prove ownership or consent.
