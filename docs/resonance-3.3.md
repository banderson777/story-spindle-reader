# Voice Designer 3.3 · Natural Resonance & Harmonic Refinement

[Open the designer](../extension/voice33.html) · [Compare five treatments](../extension/voice33.html#lab) · [Voice Designer 3.2](independent-3.2.md)

> **Never clone a human voice obtained from the internet.** Use no copyrighted, proprietary, private or unauthorized material. The independent engine accepts no training recordings, user manuscripts, third-party models or benchmark audio. In the separate cloning workflow only a live, locally recorded, physically present speaker with prior documented consent for every intended use is eligible. Do not use streams, downloads, replayed recordings, remote calls or virtual cables. Stop if rights or consent are unclear or withdrawn. Do not record anyone if personal data is prohibited.

## Try Rowan

1. Reload Story Spindle Reader **5.3.0** at `chrome://extensions` and refresh Docs. Save your Studio work before restarting its local server. You can also open the standalone designer directly from the extension folder.
2. Choose **Rowan → Neural Master → Studio Resonance**. Try “The storm is over. We are safe.” Then try a quiet conversation and a longer emotional passage you have permission to use. Confirm your text rights before generating speech.
3. Listen to the vowels in “over” and “safe” and to the start of “storm”. Under **Vowel inspection**, the blue dots show pitch estimates and the mint line shows the pitch plan. Select a cue to hear the sound in context. Skipped or unvoiced frames have no pitch estimate.
4. In **Naturalness Laboratory 3.3**, choose **Compare five versions · blind**. Use up to 600 characters. Listen to all five shuffled, level-matched takes and score vowel stability, consonant clarity, emotional fit, naturalness and listening comfort before revealing the names. Repeat with unfamiliar passages. A tie or a preference for an older treatment is a valid result.
5. Select your preferred treatment. **Use in Google Docs** saves a numerical design in the current Chrome profile. Refresh Docs and choose **My design**. **Save design** creates a small JSON file for import in the Studio export panel. For chapters, choose **Selected chapters · one file** and enter a range such as `1-3, 6`. You can change the output folder in the export panel.

The three 3.3 treatments are optional. Reader and cast shortcuts start with Rowan. All twelve independent voices are available for preview and custom designs. Opening an older numerical design preserves its treatment. Select a Resonance treatment explicitly to apply the new calibrated vocal behaviour. Reset to the original Rowan controls first if you previously entered the manual smoother-vowels adjustments and want to avoid applying them twice.

| Blind candidate | What to listen for |
| --- | --- |
| Studio Clean | The 3.1 consonant and vowel reference |
| Neural Studio | The 3.2 neural excitation and expressive pitch reference |
| Smooth Resonance | Strongest smoothing of sustained vowels and a softer closing pulse |
| Natural Resonance | Lighter shaping with more audible texture, the new designer’s initial choice |
| Studio Resonance | Balanced resonance and selective consonant regeneration, with an optional direct 48 kHz WAV |

The standard take, its receipt, browser playback and chapter encoder input use 24 kHz. The two Studio neural treatments retain the original high-rate signal for **Save 48 kHz WAV** after review. A direct high-rate WAV embeds its own PCM digest. Existing synthesis modes, treatments, voice presets, older laboratories, cast exports and Google Docs cursor reading remain available.

## Eight stages

1. **Harmonics.** The source combines the learned opening and closing curves with controlled partials. Equal-area pulse normalization limits DC offset. The vocal tract and final vowel filter set spectral warmth and how rapidly overtones decay.
2. **Moving vowels.** The filter follows the first formant from the initial to the destination vowel where applicable. It changes smoothly through the vowel, tapers at both ends and uses energy compensation. This stage skips consonants.
3. **Vocal folds.** A separate neural excitation network learns a smooth synthetic pulse across opening position, closing position, pressure, softness and complexity. Coordination adjusts coupling to the secondary fold. Rowan’s Studio calibration shifts the stock closure, tension and elasticity from 58/50/58 to 40/35/74 inside the generator.
4. **Continuity.** The source oscillator carries phase through adjoining sounds. Both sides of a voiced join approach a common pitch. A symmetric vowel filter avoids adding a time delay, and the 48 kHz synthesis path applies filtering before conversion to 24 kHz.
5. **Emotional dynamics.** The existing direction, scene, breathing and phrase controls guide pitch and effort. A rolling estimate of vocal drive, emphasis and tremor shapes pitch peaks, amplitude and tract response. Longer pauses relax that state. Scene interpretation is heuristic and can miss irony or subtext.
6. **Independent training.** A 10,902,537-parameter teacher trained locally on original numerical exercises. A compact 32 → 128 → 128 → 9 acoustic network and 5 → 48 → 48 → 1 excitation network run in the browser. The fixed grammar generated 50,000 distinct lines and 150,000 readings across 48 combinations of emotion and blend. The 157.78 hours of timing plans include pauses. The streamed resonator exercises contained 117.22 hours of active synthetic sound. They are simplified phoneme exercises, with no human performances. Every tenth line and all three of its variants were held out for validation. There were 4,070,610 training and 418,960 validation phone examples.
7. **Listening and monitoring.** The monitor searches a range of pitch periods in the rendered waveform around the planned value. It estimates vowel periodicity, pitch, harmonic continuity, harmonic-to-noise ratio, jitter and shimmer. Vowel roughness is a normalized measure of fast sample changes. These measures are approximate, depend on the voice and phrasing, and cannot judge acting quality. Breath balance, intelligibility and listening fatigue are listener ratings. No licensed benchmark audio enters these measurements.
8. **Per-voice calibration.** Each preset has its own closure, tension, elasticity and tract adjustment. Calibration applies inside the three new treatments. The five-way trial does not change preferences. Choose **Tune my design** to apply a preferred variant and optionally remember numerical preferences by voice, emotion and purpose. Use **Forget this preference** to clear them.

## Harmonics & Resonance

All 116 sliders are available with **Neural** or **Neural Master** and a 3.3 treatment. Older treatments use their original control groups. Double-click a slider to restore its default.

| Group | Four controls |
| --- | --- |
| Harmonics | Harmonic balance, harmonic stability, harmonic decay, spectral warmth |
| Vowels | Vowel smoothness, vowel openness, vowel continuity, resonance stability |
| Motion | Resonance movement, glottal softness, vocal fold coordination, airflow smoothness |
| Expression | Phase continuity, overtone strength, emotional resonance, microtexture |

## Local evaluation

On twelve fresh original Rowan lines in Neural Master mode, the following measurements used the same controls and text for each treatment. Lower roughness can also reflect softer or darker vowels. These figures do not establish a human preference.

| Treatment | Mean vowel roughness | Mean measured periodicity | Detector cues | Clipped samples |
| --- | ---: | ---: | ---: | ---: |
| Studio Clean | 0.00973 | 0.97649 | 3 | 0 |
| Neural Studio | 0.01119 | 0.95542 | 1 | 0 |
| Smooth Resonance | 0.00958 | 0.96671 | 1 | 0 |
| Natural Resonance | 0.01014 | 0.96428 | 1 | 0 |
| Studio Resonance | 0.00975 | 0.96587 | 1 | 0 |

The eleven additional presets were checked separately after Rowan. Each had lower mean roughness on three calibration lines in Studio Resonance than in Neural Studio. The comparison with George and Isabella stays in the separate, optional licensed listening page. Their recordings, identity features, outputs and weights are excluded from independent training and calibration.

## Verification and local training

The packaged browser models need no training or network access. The on-page checkpoint controls apply to the earlier 3.1 waveform repair stage. The training report includes the 3.3 model recipe, input and parameter hashes, and numerical validation errors. Source reports identify the treatment used.

- Run `node tests/resonance33.cjs --preview` to check hashes, input restrictions, voice designs, all sliders, the legacy treatments and fresh-line comparisons. The local WAVs and measurements go into the ignored `.test-output/performance33` folder.
- Run `node tests/gpu30.cjs --resonance33` and `node tests/neural28.cjs --resonance33` in the configured Playwright environment to verify CPU/WebGPU agreement, browser controls, an offline Docs fixture, the registered helper and the adjacent Studio server.
- For an optional local rebuild, use `python -B tests/train33.py` with Node, NumPy and PyTorch installed. CUDA is selected when available. Append `--cpu` for CPU training. The build first writes a candidate under the ignored test folder. Use `--install` only to back up and replace the local compact bundle after validation. The training recipe has no external data arguments. The private working files, full teacher, previews and exports are excluded from the release.
- The adjacent Studio server must allow the three 3.3 files. The Reader integration updater contains this change for other installations.

Google Docs and sync folders retain their own network behaviour. Use an unsynced export destination for private work. Input checks cannot establish legal ownership or consent on a user’s behalf.
