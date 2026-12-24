# Independent Voice Engine · Voice Designer 2.6

Reader 4.6.0 · Local Studio · 23 December 2026

[Open Independent](../extension/independent.html) · [Hear Reed, Fern, Flint and Wren in order](independent-2.6-demo.wav) · [Credits and licences](kokoro-credits.md)

## Choose a source

| Workflow | Speech source | When to use it |
| --- | --- | --- |
| Independent or Reader **Strict** | Mathematical voice generation with original sound rules. No voice recordings, neural weights, OS voices or external dictionary. | English reading when you want no third-party speech training data. Expect synthetic articulation, occasional mispronunciations and limited emotional range. |
| **Licensed Kokoro** | The local Kokoro v1.0 bundle with a fixed list of 28 English stock voices, including George and Isabella. | More natural stock speech if the documented model exception meets your requirements. No reference audio, cloning, custom profiles or fallback models here. |
| Reader **Standard** | Existing local Kokoro playback with bundle checks. | The previous cursor reader. It retains its settings and does not ask for the two Designer confirmations. |
| Older Designer, Storyteller, Full Cast and Studio dialogue tools | May use other models, cached material, libraries and human references. | Separate workflows with their existing safeguards. They have no blanket clearance from this review. Use Independent when those sources are unacceptable. |

> **WARNING — Never clone a human voice from the internet.** Never use downloads, file imports, streams, calls, replays, virtual inputs, audiobooks, impressions or remote speakers as human cloning sources. The separate live cloning tool requires a physically present speaker, a physical local microphone and explicit documented consent for recording, cloning, modification, storage and every intended use. Stop if permission changes or provenance is uncertain. A microphone cannot establish who is speaking or whether a recording is being replayed. Do not clone anyone where personal data is prohibited.
>
> Do not supply copyrighted, confidential, proprietary or third-party personal information, text, art, voices, performances, data or recordings. Use original, unprotected test material. Respect the rights of authors, publishers, narrators, performers and artists. No impersonation, endorsement claims or extraction of an actor’s identity. The reviewed Kokoro model exception never relaxes these input rules.

## First use

1. To try the independent engine immediately, open **extension/independent.html** in Chrome. Click **Use original example**, choose a voice and confirm the input is allowed. Click **Generate speech**, then **Play**. Each passage can contain up to 6,000 characters and six minutes of speech. Split longer passages. Generation runs on your CPU and can briefly occupy the page.
2. Adjust the four groups of controls. **Reset** restores the selected voice. **Save design** and **Load numerical design** exchange a preset name and 24 numbers. There is no recording in the file. The age control is a vocal effect, with no claim to predict actual age.
3. Expand **Pronunciation editor**. Amber words use spelling guesses. Enter a line such as `river = R IH V ER` using the displayed codes. Check names, abbreviations, figures, symbols and words with multiple readings by ear. Spell out unusual symbols. The preview shows up to 120 words. Changing text or pronunciation clears the input confirmation.
4. Listen and check the measurements. Confirm the intended use to enable **Save WAV** and **Save source report**. Keep the pair with matching filename suffixes. Changing the voice or settings invalidates the take. Reports omit the user's passage and pronunciation entries. They record the voice, controls, speed, review assertions and any use of a custom rule. They cannot establish legal permission.
5. For Google Docs, reload **Story Spindle Reader** at `chrome://extensions` and refresh open Docs tabs. Open the extension's **Options → Independent engine**. **Use in Google Docs** saves the numerical design and enables Strict in local extension storage. Refresh the document after saving. The design excludes the editor’s text, speed and pronunciation overrides. Reader has its own speed selector.
6. Put the cursor in a body paragraph and press **Alt+R** or click the extension. Choose **Strict**, confirm the text source and press Play. **Read from here** resets permission. Strict disables the cast tools and refuses requests to pass the document to them. **Standard** returns to Kokoro. Refresh other open tabs to pick up mode changes.
7. For Studio, save active work, restart the local server and refresh. Open Voice Designer or AI Voice Actor and use the new links. These open separate tools. Use WAV exports for later production. Opening **licensed.html** from disk only provides source details. Use the installed extension or local Studio for Kokoro synthesis.

## The eight parts of this release

| Part | Implementation |
| --- | --- |
| 1. Independent speech | [Speech generator](../extension/speech26.js) builds a glottal excitation, airflow, turbulence, stops, moving resonances and pauses at 24 kHz. |
| 2. Original voices | Reed, Fern, Flint and Wren use numerical pitch, texture, timing and expression controls. They contain no actor samples or identity embeddings. |
| 3. Pronunciation and articulation | [English rules](../extension/english26.js) expand numbers, look up common words, estimate unfamiliar words and accept explicit sound sequences. |
| 4. Acoustic review | Duration, pace, peak, RMS level, active frames, near-clipping, jumps and pronunciation estimates are measured locally. They do not score acting authenticity or identify speakers. |
| 5. Synthetic training examples | **Generate 12 examples** renders three original lines across four presets. Save the combined WAV and report. Each example has settings, text and word-grouped sound intervals. Sample starts are inclusive and ends exclusive. Divide by 24,000 for seconds. No manuscript, user design or imported audio enters this set. It does not retrain a model. |
| 6. Source records | [Source register](../extension/register26.js) records 11 source groups, eligibility, stock IDs, checksums, attributions and licence texts. Use **Save register** for JSON. Retain the [earlier inventory](speech-model-inventory.json) and [audit](speech-model-rights-audit.md) for background. |
| 7. Strict isolation | Independent loads local scripts with network connections disabled. There is no native speech bridge, microphone or arbitrary model input in that page. Strict in Reader uses the same synthesizer. These are explicit per-workflow choices, not a machine-wide lock. |
| 8. Generation and export checks | The [workbench](../extension/workbench26.js) checks register integrity and source eligibility, requires input approval for user text, reconfirms the settings and verifies the PCM digest before export. The fixed examples need no manuscript permission. The [native verifier](../native/verified26.py) checks both Kokoro files before licensed rendering and again before each licensed download. |

### Local files and trust boundaries

Generated sound is mono 16-bit PCM at 24 kHz. WAV comments carry source information and the SHA-256 of the audio samples. To compare a source report, hash only the PCM data chunk, excluding the WAV header and tags. The register and checksums detect mismatches against this installation's reviewed files. They cannot authenticate a publisher, protect against replacement of the application itself, validate training contracts or prove consent. Source reports are user-held records, not signed certificates.

The independent page needs no server. Licensed uses the installed Chrome native helper or same-origin loopback Studio. No audio, scripts or designs are sent to a speech service. Google Docs itself is an online application. Browser extensions, downloads, backups and cloud-synced folders have their own privacy settings. Use a non-synced destination for private work. The app does not disable OneDrive or browser sync.

## Kokoro use and attribution

The exception covers **stock inference only** in the new licensed workspace. [Hexgrad’s model card](https://huggingface.co/hexgrad/Kokoro-82M#training-details) lists public-domain and permissively licensed sources, less than one hour of Koniwa tnc under CC BY 3.0, less than eleven hours of SIWIS under CC BY 4.0, and synthetic speech from closed providers. It does not provide a full item-by-item chain of permission or speaker releases. No raw corpus was downloaded or used for local training in this release.

The model’s [Apache 2.0 licence](https://www.apache.org/licenses/LICENSE-2.0) allows royalty-free commercial use under its terms. Follow section 4 when redistributing the work or derivatives, including licence copies, retained notices, applicable NOTICE content and identification of changed files. The local bundle is used unchanged. The [ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) and runtime are separate from the base model. The English style vectors are used as part of that existing bundle. No independent performer release for each vector was established. This update distributes no model weights, recordings or runtime binaries.

| Reviewed local file | SHA-256 of the installed file |
| --- | --- |
| kokoro-v1.0.onnx | `beb0d1848dee9a49da392cc3df26958d46cfa35d321edf434f52949153f0df3a` |
| voices-v1.0.bin | `bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d` |

The checksums identify the installed conversion and voice archive, not the upstream training checkpoint. The native helper uses the existing local audio installation. It reuses a verification within one process while file metadata is unchanged. If either file differs or is missing, generation stops. Restore the reviewed files or choose Independent. Review new versions, sources, voice permissions and licence terms before changing the register and release pins.

**Keep the [full attribution](kokoro-credits.md) with Kokoro work.** Licensed WAV comments and JSON reports include credits and licence texts. Use **Save licence and credits** for a separate copy. Some editors strip metadata. Retain the credits in accompanying materials if converting or publishing. The Chrome audiobook exporter writes a companion credits file when it detects stock IDs. Studio's browser cast WAV includes a notice for detected stock IDs. The notice covers only that component. Audit derived voices, older caches, other exports and all other material separately.

The [Koniwa collection](https://github.com/koniwa/koniwa) and [SIWIS database](https://datashare.ed.ac.uk/handle/10283/2353) are credited as reported upstream sources. Neither a model licence nor attribution establishes rights to impersonate someone. [Creative Commons explains the limits concerning privacy, publicity and moral rights](https://creativecommons.org/licenses/by/4.0/). Obtain any additional permissions needed for publication. Where direct evidence is required for every training item or performer, use Independent.

## Verification

Run `node tests/speech26.cjs` and `python -B tests/policy26.py` from the project directory. The latter checks disposable modified files and leaves installed weights alone. With Playwright Chromium, the registered helper and adjacent Studio installed, run `node tests/independent26.cjs`. It uses a temporary profile, a simulated Docs editor, the original example and matching WAV/report checks. It never requests a microphone.
