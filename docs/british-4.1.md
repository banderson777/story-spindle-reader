# Story Spindle Voice Designer 4.1
## British Neural Voices & Commercial Rights Manager

> [!WARNING]
> **Never clone a human voice from the internet.** Only a physically present, consenting speaker recorded live on this computer may participate in commissioned recording. Never import voices or source clips, replay recordings, use a virtual cable, imitate a performer or train on synthesised stock speech. Exclude copyrighted, proprietary, confidential and personal material from manuscripts, scripts, examples and references. A voice can identify someone. If no personal data may be processed, skip human recording and use Strict. Stop if consent is uncertain or withdrawn.

**No commercial or publication grants ship with this release.** The installed British stock voices are optional private auditions and private exports. This is an application restriction. File checks cannot establish performer consent. Keep private exports local. Never publish them or use them in commercial work.

### 1. Choose a British voice

Save any work, reload Reader 6.1.0 at `chrome://extensions` and refresh Google Docs. Place the cursor, press **Alt+R**, select **Neural Library · UK & US** and choose a voice. Confirm your text and private use. The **Neural Voice Library 4.1** link opens auditions and the rights panel. After restarting local Studio, use **Sound studio → Neural Library**. These interfaces share the same installations and reviews.

On a new Windows machine complete Reader setup first. **Setup British Library.cmd** is an explicit network installation. It verifies or installs the existing Piper runtime and US library, then fetches the two pinned model packages, configurations and source cards. It downloads no source recordings. Normal synthesis has no download or cloud fallback. The audio root defaults to `H:\Frameforge\audio`, overridable by `FRAMEFORGE_AUDIO_ROOT` for all processes. Keep it and the export directory on local, non-synced storage. Reader uses the existing `spindle40` runtime. UK models, reviews and projects live in `spindle41` outside the source tree. No extra browser permissions or per-document scripts are required.

| Library | Local identifiers | Initial permissions |
| --- | --- | --- |
| Northern England, male | `northern` | Private listening and direction |
| Southern England, female | `south01` through `south28`, one model with speaker indices 0–27 | Private listening and direction |
| US English | `joe` and `mike` | [Original private-only policy](neural-library-4.0.md) |
| Professional UK candidates | Nine reserved ReadSpeaker entries | Locked |
| Commissioned UK | `studio-male` and `studio-female` | Locked |

### 2. Review sources

The [pinned registry](../native/registry41.json) records the source revision and SHA-256 of each package component. **Refresh checks** verifies files and reviews. A changed or missing package remains unavailable. The installer refuses unexpected existing files.

Both the [Northern model card](https://huggingface.co/rhasspy/piper-voices/blob/6f75de497640247e030d7607ac2a5fe335b6f8e9/en/en_GB/northern_english_male/medium/MODEL_CARD) and [Southern model card](https://huggingface.co/rhasspy/piper-voices/blob/6f75de497640247e030d7607ac2a5fe335b6f8e9/en/en_GB/southern_english_female/medium/MODEL_CARD) identify [OpenSLR 83](https://www.openslr.org/83/), Demirsahin, Kjartansson, Gutkin and Rivera, Google, 2020, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The Northern base is [Flemish rdh](https://github.com/r-dh/dutch-vl-tts), reported CC0. The Southern base uses reader 92 of [Hi-Fi TTS](https://www.openslr.org/109/), Bakhturina, Lavrukhin, Ginsburg and Zhang, NVIDIA, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

[Piper](https://github.com/OHF-Voice/piper1-gpl) is GPL-3.0-or-later. Review its [commercial-use guidance](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md) separately from source data, weight distribution, manuscript and [performer rights](https://www.gov.uk/government/publications/performers-rights/performers-rights). The dataset labels alone leave individual release scope and underlying text permissions unresolved. Do not infer permission from the voice name, a public model card, a download or a successful synthesis. The installed packages remain unmodified. Keep credits with the audio and separately check any required attribution, share-alike and distribution conditions.

### 3. Record or suspend a permission

Use **Manage Voice Rights.cmd** under the same Windows account used for synthesis. Only an authorised reviewer should use this tool. Review the agreements outside the browser. Select the precise profile and **Open evidence folder**. Supply separate, redacted evidence with no personal or confidential details. Keep signed originals separately under appropriate access controls.

| File under `spindle41\reviews\<voice>` | What the reviewer must verify |
| --- | --- |
| `licence.pdf` | Engine, model, package and output rights including versions, editions, territories, duration and restrictions |
| `performer.pdf` | Informed releases for all relevant performances, synthetic use, direction and intended media |
| `sources.pdf` | All source speech, prompts, base training, fine-tuning, copyright, attribution and redistribution obligations |
| `training.pdf` | Commissioned projects only. Recording, consent to training from scratch, transformation, retention, storage and withdrawal terms |

Enter a public reference, conditions, attribution and an inclusive review date in UTC. Use the earliest applicable deadline. Only select permissions the evidence supports. **Private** is required for playback. **Direction** covers delivery changes. **Commercial** permits internal production. **Publication** additionally requires Commercial. **Training** applies only to commissioned voices. Saving a review replaces the previous one and lifts a suspension after confirmation. Review every profile separately.

Reviews and capture notes use a Windows account-bound integrity seal. The manager checks PDF headers and distinct hashes, binds approvals to evidence and assets and logs review events in `history.jsonl`. It cannot read contracts, authenticate signatures, detect every replay device, enforce territory or track withdrawal automatically. Protect the Windows account, data and binaries. Anyone controlling that account can affect local checks. The review fields are visible locally and may be written into credits.

For withdrawal select **Suspend all uses** immediately. Stop playback, discard buffered takes, halt external training and quarantine affected files and models. Honour deletion and recall obligations. The application blocks new authorised operations and checks active exports again. It cannot recall existing exports. Keep suspension markers in place. Deleting an entire stock review directory restores the initial private-only default. Refresh checks, reopen exports and refresh Docs after any change.

### 4. Professional offline adapter

The [British catalogue](https://www.readspeaker.com/languages-voices/british-english/) and [speechEngine SDK](https://www.readspeaker.com/products/speechengine-sdk/) are leads for a separately contracted offline integration. No vendor SDK, voice, contract or vendor-specific executable is included. All nine entries remain disabled. No vendor service is contacted.

The Story Spindle adapter protocol requires a trusted, separately supplied Windows bridge in `spindle41\professional`. This is a custom interface, not a vendor file format. For example, `rs-alfie` requires `ReadSpeakerBridge.exe`, `rs-alfie.lic` and `rs-alfie.voice`. Verify the SDK installation, voice files, offline licensing and network isolation before approving. The three integration files are hash-bound. Dependencies external to them need separate review.

The helper runs only the fixed executable with `--offline-stdio`. It sends one UTF-8 JSON object on stdin with `voice`, `license`, `package`, `rate` (22050), `offline` (true), `format` (text or ssml) and `text`. Return one binary mono PCM16 22,050 Hz WAV on stdout within 90 seconds or fail. The executable must work fully offline and fail closed if the local licence or requested controls are unavailable. Never enable a bridge that logs or transmits text. Browser input cannot supply commands, file paths or arbitrary SSML.

### 5. Audition originals

Choose **Original** for engine defaults at 1× with no Story Spindle processing. Pick a different comparison voice and **Prepare two takes**. Listen to each in full, rate intelligibility, naturalness and comfort, then reveal the random order. Scores are temporary. **Use in Google Docs** stores the selection, delivery and speed. Refresh Docs to load them.

### 6. Direct the performance

**Paced** changes rate and pauses. **Auto director** uses the local scene and speaker cues. Manual presets include Joy, Relief, Whisper, Sadness, Anger, Fear, Question, Affection and Suspicion. Piper adjusts timing and level. These are delivery approximations. The optional bridge also receives escaped pitch and prosody instructions. For a restricted contract select Original unless direction has been explicitly reviewed.

### 7. Export a cast

Open **Export audio** or **Cast & chapter export**. Choose a narrator, enable character casting, check unknown dialogue, and select chapters such as `1-3, 6`. Choose a non-synced local folder, MP3 or WAV, and intended use. Every new load defaults to private listening. The permission panel lists missing cast permissions. Confirm manuscript rights and every contract condition yourself.

The native writer checks the selected cast before rendering, restricts each passage to that cast and checks again after encoding before writing audio. A blocked cast cannot be silently switched to private. Each completed file has a companion `.credits.txt` with source information, delivery, scope and checksums. For split exports, earlier completed files remain on disk if a later chapter fails. Standard, Strict, Storyteller and Full Cast retain their existing policies. They do not receive commercial approval from this manager.

### 8. Prepare a commissioned neural voice

Start with a fresh commissioned slot. Never mix performers or change identity within one project. Save a **Training**-only review first. Use the desktop **Commissioned recording studio** with a present performer. Enter one original line, confirm the permissions and record 2–55 seconds through a physical microphone. Each accepted take is mono 24 kHz PCM16. Check the result yourself for accuracy, room noise and pronunciation. Exclude unwanted takes and their matching notes together before preparing.

**Prepare Piper dataset** checks sealed capture records, consent evidence, hashes, length, level and clipping. It writes `metadata.csv`, `dataset.json` and `piper-arguments.json` under `spindle41\studio\<voice>`. No uploads, pretrained voice checkpoints or automatic training. One take can test preparation, but adequate coverage and a separate quality review are required for a usable model.

An authorised operator must use a separately provisioned [offline Piper training environment](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/TRAINING.md) with the project as working directory. Review the generated argument list before passing it to the training Python interpreter. It specifies en-gb, 22,050 Hz and training from scratch. Reconfirm consent before starting and throughout training. Keep caches, checkpoints and logs local. Document the resulting model and verify it came only from the reviewed dataset. Place the approved single-speaker Piper export in `release\model.onnx` and `release\model.onnx.json`. Reopen the manager and review Training plus the permitted playback and export scopes. Model provenance still requires human verification.

### Verification

Use the Reader audio Python with `-B tests/policy41.py` for isolated review, suspension, expiry, capture preparation, simulated bridge and commercial export tests. With the libraries installed and the existing test dependencies available, run `node tests/neural28.cjs --library40 --exports --british41` for synthetic Docs and Studio exercises. Tests use no live performer or real commercial approval.
