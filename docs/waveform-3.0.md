# Independent Neural Waveform Synthesis

Story Spindle Voice Designer 3.0 · Reader 5.0.0

[Open Waveform 3.0](../extension/voice30.html) · [Naturalness Laboratory 3.0](../extension/voice30.html#lab) · [Earlier voice controls](natural-2.9.md) · [Export chapter ranges](neural-2.8.md#combine-a-chapter-range)

> **Strict source warning**
>
> Never use copyrighted, proprietary, confidential or third-party personal material. Never clone a human voice from the internet. Independent synthesis has no cloning, recording input, downloaded speech models or microphone access. Only the separate cloning workspace may use a physically present speaker recorded live on this computer with informed, documented consent covering each intended use. No calls, streams, replays, virtual audio sources, downloads or impersonation. Stop if rights or consent are uncertain or withdrawn. If no personal information may be processed, do not record anyone.

## First listening test

1. Reload Story Spindle Reader in `chrome://extensions`, verify version **5.0.0** and refresh Google Docs. Save your work and restart Studio to load its new file list. You can also open the local HTML file in Chrome to work offline.
2. Choose **Rowan** or **Elowen**, **Neural** and **Preset** pronunciation. Select **Use original example**, review the source, confirm the rights statement, then **Generate speech** and **Play**. The first render builds the local models.
3. Under **Naturalness Laboratory 3.0**, select **Neural vs. Natural 2.9**. Start with one short original line. Prepare the blind test, listen through each take and rate naturalness, clarity, emotional authenticity and comfort before revealing the voices. Repeat across different speakers, questions and narration. The three-way session adds Neural Master.
4. Use **Tune my design** in either neural mode for personalisation. The first round varies emotional delivery. Further rounds vary articulation, acoustic colour and refinement. Choose a take after hearing all three. Optional preferences store only numerical controls, weights and a count for a preset, primary emotion and purpose. Choose **Forget this preference** to remove that combination.
5. **Save design** writes an 84-control numerical file with direction, mode, voice and training pass count. **Use in Google Docs** saves it to the current Chrome profile. Refresh Docs, open Reader with **Alt+R**, select **Strict** and **My design**, then confirm your text. The reading speed is controlled separately. Local pronunciation dictionary entries remain editor-only.
6. For dialogue or a book, use **Cast & MP3 export** in Chrome or local Studio. Select a 3.0 narrator and role voices or import your design. For one combined file choose **Selected chapters · one file** and enter a range like `1-3, 6`. Check the numbered list before rendering. Chapter numbering includes a detected opening section. Keep the credits file with the export.

### Synthesis modes

| Mode | Behaviour |
| --- | --- |
| Classic | Runs the original 2.6 synthesizer with the 24 shared controls. Later presets use their original numerical settings for those controls. |
| Natural | Runs the 2.9 engine with the first 68 controls. |
| Neural | Uses the new physical source, overlapping waveform corrections and adaptive filters. |
| Neural Master | Adds a second network pass. It selectively blends estimates where local curvature falls in rough non-sibilant regions. A smooth passage can have very few changes. |

The earlier workspaces and designs remain available. Import a 2.6–2.9 design into Waveform to add the new defaults. Use Natural for an exact 2.9 comparison with identical controls, direction, pronunciation, speed and pass count. The new engine accepts 4–32 passes. Older designs with fewer than four passes use four when upgraded. To keep the original output, use the corresponding earlier engine.

### Sixteen new controls

| Control | Listen for |
| --- | --- |
| Neural waveform strength | Contribution of the predicted samples. At zero, physical and acoustic refinements remain active. |
| Harmonic purity | A more damped secondary vocal fold and reduced high-frequency texture. |
| Spectral smoothness | Gentle softening of the upper spectrum. |
| Vocal density | More weight in the lower frequencies. |
| Resonance continuity | Smoother pitch and vocal tract movement between sounds. |
| Micro-pitch variation | Small continuous fluctuations in planned pitch. |
| Vocal excitation | Changes in glottal drive and fold response. |
| Acoustic transparency | More or less upper-frequency presence. |
| Consonant attack | Strength of consonant beginnings. |
| Sibilance suppression | Attenuation of upper frequencies during fricatives. |
| Vowel sustain | Changes to vowel length. |
| Breath integration | Breath cue level and air mixed into voicing. |
| Emotional texture | How strongly phrase effort and air affect the sound. |
| Expressive momentum | Timing and carry-over of effort across sounds and pauses. |
| Identity preservation | Limits new pitch, resonance and neural changes around the selected preset. |
| Artifact suppression | Smoothing of rapid signal changes and the amount of second-pass repair. |

Double-click a slider to restore its preset value. For grainy speech, try moderate increases in spectral smoothness and artifact suppression before adjusting clarity. If an S becomes hard to distinguish, reduce sibilance suppression.

## What the eight stages do

1. **Source generation.** Eight original English exercises are rendered with 12 independent presets, seeded control variations and synthetic direction. Each of 96 readings supplies 128 sample windows. Clean targets, hiss, interference, alternating grain and isolated impulses are generated in memory. The generator has no input parameter for a user's text, audio or model files.
2. **Physical simulation.** The waveform modes add a damped secondary fold and a compliant vocal tract wall to the earlier pressure, articulation, resonance and air model. These are numerical approximations.
3. **Waveform synthesis.** A locally initialised 12 → 16 → 4 network learns four PCM sample corrections per window. It uses local second differences so it can focus on texture. Predictions overlap every two samples. The three networks run from original numerical recipes. The new model is a hybrid residual synthesizer, with the physical model providing the underlying speech.
4. **Refinement.** Adaptive filtering treats vowels, consonants, breaths and sibilance separately. Master evaluates a second pass and accepts lower-curvature local estimates selectively. The final output stays at the independent engine's 24 kHz sample rate.
5. **Performance.** Local phrase, emphasis and emotion cues change pitch, air, vocal pressure and sound duration over time. Auto is a rule-based interpretation and can miss subtext. Explicit primary and secondary directions remain available.
6. **Identity.** Numerical presets anchor pitch and vocal tract geometry. The reported peak pitch adjustment measures the new planned shift in semitones. It cannot identify a person or certify perceived identity.
7. **Preference learning.** Optional three-way choices update numerical preferences for the 16 new settings. This is separate from waveform training. The George and Isabella page is listening-only. Its stock audio never enters training, preference updates or the independent analyser.
8. **Evaluation.** The laboratory combines shuffled level-matched comparisons, pitch and breath inspection, the measured spectrum, scorecards, chapter auditions and checkpoint validation.

## Interpreting the laboratory

- **Sound inspection** shows the pitch plan and a measured spectrum at the selected time. The 1,024-sample Hann window spans about 43 ms. The spectrum displays 0–6 kHz. The five vowel markers show energy near harmonics of the planned pitch. They do not measure the speaker's identity. Breath markers and pause timing come from the plan.
- **Listening history** is optional. The browser can remember wins and ties across completed two-way comparisons with naturalness rated on both takes before reveal. The percentage counts ties in the denominator. Clear the counts to start a new evaluation. The scorecard separates blind ratings from later edits and excludes the passage and recordings.
- **Audition a chapter** accepts up to 60,000 characters of original text. It renders one bounded section at a time. Pause, resume, skip, stop or clear the chapter. Changing the design stops the audition. Section breaks can add pauses and reset emotional context. Use the export workflow to save audio.
- **Local WebGPU** is optional for waveform inference in the designer. Predictions are checked against a CPU reference. Unavailable adapters, failed checks or GPU errors trigger CPU rendering. Training, Docs playback and file export use the CPU. Browser GPU support does not guarantee hardware acceleration. The processing mode appears in the acoustic review.
- **Checkpoints.** The browser retains pass counts. Training an additional four passes promotes the candidate only when its held-out error is below both the existing checkpoint and the untreated signal. Otherwise the earlier checkpoint remains active. You can also roll back manually. This safeguard measures numerical reconstruction, not perceived performance.

## Source register and limits

Open **Independent Training Source Register → Save training report** for the original exercises, seed, model dimensions, training and validation counts, source flags and SHA-256 checksums for the recipe, numerical inputs, targets and parameters. The two earlier controllers have separate entries. Generated arrays are rebuilt locally. **Save source report** ties a reviewed output to its PCM checksum and numerical settings. A checksum helps reproduce a result. It cannot establish legal clearance, permission or emotional quality.

The waveform model uses 9,216 training windows and 3,072 validation windows from two held-out lines. The four-pass local test gave mean squared error of approximately 0.000388 versus 0.000480 for untreated, deliberately degraded synthetic windows. This measures the predicted corrections on that narrow validation set. No human listening preference or parity with professional narration has been established. Electronic timbre, pronunciation errors and imperfect emotion cues remain possible.

The independent editor blocks network connections. Google Docs itself is online. Studio serves the page and handles export over loopback. Use a non-synced local folder when saving material you want to keep on this PC. Browser downloads, OneDrive and Chrome settings remain under your control. No additional speech models, datasets, packages or cloud accounts are required for the standalone editor. Existing native export prerequisites and separate licensed and legacy workspace policies still apply.

## Checks for developers

- `node tests/waveform30.cjs --preview` checks all controls, voices, design validation, timing, repeatability, earlier modes and source restrictions. The optional preview writes an original synthetic comparison WAV and a training report under `.test-output/performance30`.
- `node tests/gpu30.cjs` checks offline CPU and WebGPU agreement where available and renders each mode.
- `node tests/neural28.cjs --waveform` exercises the unpacked extension, simulated Docs page, standalone editor, local Studio and licensed benchmark. The browser suite uses Playwright with an existing registered helper and adjacent Studio workspace.
- `python -B tests/output28.py` covers folder selection, cancellation, voice and mode validation, and five local encoding formats.
