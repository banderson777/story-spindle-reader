# Voice Designer 3.1 · Voice Purity & Acoustic Restoration

[Open the local designer](../extension/voice31.html) · [Listening laboratory](../extension/voice31.html#lab) · [Waveform 3.0](waveform-3.0.md)

## Hear the difference

1. In Chrome, reload **Story Spindle Reader 5.1.0** at `chrome://extensions`, refresh open Docs tabs and open the independent designer. For Studio, save your work and restart the local server to load its updated file list and encoder. The installed helper registration stays the same.
2. Select **Rowan**, **Neural Master** and **Clean**. Try “The storm is over. We are safe.” Confirm the rights statement and choose **Generate speech**.
3. Listen to the start of “storm”, the end of “safe” and the transition into “over”. In **Artifact check**, choose a flagged sound to hear up to 0.35 seconds before and 0.55 seconds after it. The spectrum moves to the flagged sample. Only the temporary listening excerpt has a fade at its edges.
4. Under **Naturalness Laboratory 3.1**, select **Compare all three acoustic treatments** for up to 600 characters. Use the same listening volume, rate each take before revealing it and save a scorecard if useful. The lab randomizes order and matches active speech levels. Direct WAV exports retain their original levels.
5. Return to **Acoustic treatment** to select your preference. Use **Save design** to carry the numerical settings into Studio or **Use in Google Docs** to store them in the current Chrome profile. Refresh the document and select **My design** in independent mode. Use **Export audio · MP3 or WAV** for a chapter range such as `1-3, 6`.

| Treatment | What you hear |
| --- | --- |
| Original | The 3.0 engine at the same settings and training pass count. Imported older designs start here. The original version pages remain available. |
| Clean | Default for new designs. Gentler consonant starts, smoother joins, filtered air and adaptive high-frequency control. |
| Studio Clean | A stronger de-esser and local spike repair. For troublesome consonants the engine renders a second, softer candidate. It replaces only spans that pass energy and sharpness checks. This can take longer and may soften diction. |

The treatments work with all twelve independent presets. Neural and Neural Master use all 84 controls. Natural uses the first 68 controls and the improved physical generator. Classic retains the 24-control generator and receives final filtering only. Its alerts can persist. Use the **Clean 3.1** and **Studio Clean 3.1** shortcuts in Reader or the cast list for Neural mode. A saved design carries other modes and custom controls. The new engine generates speech from text. It does not process existing recording files.

## What changed

1. **Consonant noise** uses a shaped turbulence envelope and a gentler stop release. Consonant timing stays anchored to the speech plan.
2. **Transitions** approach the lower gain across each join over up to 144 samples per side. A quiet consonant no longer starts at the preceding vowel’s full gain.
3. **Vocal folds** use pitch-dependent smoothing and smaller random cycle variations to reduce roughness.
4. **Air and buzz** use separate filtering for breath gestures and continuous airflow while retaining voiced resonance and intentional whisper cues.
5. **De-essing** tracks fast changes in the signal, attenuating high frequencies more during noisy consonants. Studio Clean also checks for isolated spikes relative to both adjacent samples.
6. **Waveform training** uses the local `waveform-31.1` recipe. A deterministic 12 → 16 → 4 network learns corrections from eight fixed synthetic exercises across twelve voices. Six lines supply 9,216 training windows and two different lines supply 3,072 validation windows. Consonants and onsets receive extra coverage. The training report includes the recipe, hashes and validation errors. The 3.1 checkpoint history is separate from 3.0.
7. **Detection and repair** checks for near-clipping, abrupt joins, excessive edge energy in the first 2 ms, large sample steps and bright consonants. The first 100 cues per scan include phone, word number and time. Studio Clean runs the alternate excitation in full context and crossfades only selected consonants. The before and after counts in the source report refer to the final filter, after any alternate spans have been chosen.
8. **Controlled listening** compares all three treatments with the same passage, speaker, mode, pace, direction and pass count. The older Natural versus Neural sessions still use their original engines.

## Local checks

Rowan, Neural Master, four passes, default settings, “The storm is over. We are safe.” The maximum step is the largest absolute change between adjacent samples on a scale where full amplitude is 1.

| Measurement | Original | Clean | Studio Clean |
| --- | ---: | ---: | ---: |
| Maximum step | 0.19768 | 0.13782 | 0.10010 |
| Flagged sounds | 5 | 0 | 0 |
| Consonants replaced | 0 | 0 | 4 |

A separate check used all twelve voices in Neural Master on “Please shut the gate. Is the frost still there? Yes, we should be home by six.” Original produced 134 cues in total, Clean 13 and Studio Clean 9. Average signal power stayed within 0.2 dB of Original. None of the 36 takes clipped.
 The detector can miss audible defects and can flag intentional consonants. Listen for intelligibility, expression and residual grain. The held-out error measures recovery from simulated damage and cannot establish human naturalness.

Run `node tests/purity31.cjs --preview` from the project folder to recreate the comparison, individual WAVs, metrics and training report in `.test-output/performance31`. The combined WAV plays Original, Clean and Studio Clean in order. If the previous comparison is present, the test also checks its entire PCM payload against Original. The browser suites accept `node tests/gpu30.cjs --purity` and `node tests/neural28.cjs --purity` in the local test environment.

## Rights and privacy

**Never clone a human voice obtained from the internet.** Use no copyrighted, proprietary, private or unauthorized material. Only a physically present speaker recorded live on this computer with documented, informed consent for each intended use may be considered in the separate cloning tool. Never use a replay, remote call, stream or download. If personal data is prohibited or rights are uncertain, use independent synthesis only.

Independent training has no file, microphone, manuscript, benchmark or external model input. It uses the built-in numerical generator and fixed exercises. George and Isabella remain in the separate licensed comparison workflow. Their performances never supply training targets, identity information or restoration settings. Rights confirmations cannot establish ownership or consent on the user's behalf.

All new processing runs on the device. The local Studio server and Reader helper handle exports. Google Docs and cloud-synced folders retain their own sync behavior. Choose an unsynced destination for private output. No publication step is required.
