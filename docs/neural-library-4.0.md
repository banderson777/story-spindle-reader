# Story Spindle Voice Designer 4.0

## Start with a listening test

1. After saving your work, reload **Story Spindle Reader 6.0.0** at `chrome://extensions` and refresh Google Docs. Check for **v6.0** at the lower right of the pop-up. Use **Neural Library · Joe & Mike**. For local Studio, restart the server and open **Sound studio → Neural Library**. The library needs the extension's native helper or the local Studio server. Opening its HTML from disk cannot reach either service.
2. Select **Original** to hear the voice at Piper's default settings. Use the included example or short original English text. Confirm the rights and private-use terms. **Listen** plays the current selection. **Stop** discards the current playback.
3. For a blind comparison choose **Prepare two takes** before listening to the named voices. Both use the same text and Original settings, in random order. Keep playback volume fixed. Play each take to the end and rate intelligibility, naturalness and listening comfort. Reveal the names or discard the round. Scores remain in the tab. Changing the text clears the round and resets consent. One round is subjective and the original recordings can differ in loudness.
4. In the extension, **Use in Google Docs** saves the voice, delivery mode and rate to this Chrome profile. Refresh Docs. Put the cursor in the text, open Reader, check the passage and confirm its rights. The library runs separately from Standard, Strict, Storyteller and Full Cast.

## Delivery and chapters

| Setting | Behavior |
| --- | --- |
| Original | Default Piper synthesis, 22,050 Hz mono. No Story Spindle filtering, pitch change or speed adjustment. |
| Paced | Adjust the rate from 0.7× to 1.5× and add a short pause between sentences. |
| Auto director | The existing director interprets text and scene cues. Piper receives restrained changes to rate, level and pause length. This does not train the voice to act or reproduce a particular performer. |

For an audiobook draft, open **Export audio** in Reader or **Cast & chapter export** in the library. The standalone exporter accepts an original manuscript. Choose the private Joe and Mike source before loading it. Select the narrator and optionally assign the second voice to individual dialogue roles. Check attribution and unknown speakers. Auto uses the speaker, dialogue tags and scene history during cast export. A designer audition treats the short sample as one passage.

Enter chapter numbers such as `1-3, 6` under **Selected chapters · one file**. Choose a local unsynced folder and check both confirmations. Keep the credits alongside the output. Standard Piper WAV is 22,050 Hz. The existing MP3 formats and resampled 48 kHz master remain available. Chapter exports join separately generated passages with pauses even in Original mode. Piper may vary slightly between takes.

Studio uses the local library and cast exporter. The separate film-generation, clone and accent workflows do not receive these voices. The earlier independent designer, Rowan, 132 numerical controls and previous labs remain available for compatibility. Development of Rowan is paused. Its processors are bypassed for Piper.

## Rights, sources and boundaries

> **Private local stock listening only.** Do not publish, redistribute, commercialize, imitate anyone, clone these voices or use the audio for training. Use only original unprotected text without proprietary or personal material. Never use internet voices for cloning. Any cloning in separate legacy tools requires a physically present, informed, consenting performer recorded locally and documented rights for every intended use. Stop if rights are uncertain or withdrawn.

Joe and Mike are third-party stock models outside Strict. The [pinned register](../native/registry40.json) includes the repository revision, individual file hashes, scope, sources and unresolved rights. **Files verified** confirms identity of the model, configuration and model card. It does not establish legal clearance.

| Component | Source and review |
| --- | --- |
| Joe and Mike | [Joe card](https://huggingface.co/rhasspy/piper-voices/blob/6f75de497640247e030d7607ac2a5fe335b6f8e9/en/en_US/joe/medium/MODEL_CARD) and [Mike card](https://huggingface.co/rhasspy/piper-voices/blob/6f75de497640247e030d7607ac2a5fe335b6f8e9/en/en_US/mike/medium/MODEL_CARD). Both report [Open Home Foundation and Nabu Casa volunteer TTS data](https://github.com/OHF-Voice/voice-datasets), CC0. |
| Base voice | Both cards identify the [rdh Flemish base](https://github.com/r-dh/dutch-vl-tts), CC0, using sentences from Mozilla Common Voice. Earlier versions with the same filenames may have different ancestry. They fail this library's hash check. |
| Runtime | [Piper 1.9.2](https://pypi.org/project/piper-tts/1.9.2/), GPL-3.0-or-later, installed separately with pathvalidate. Its package includes language resources for other languages. These two English models use the English phonemizer. The runtime and model files are outside the project. |
| Limits | [Piper's licensing guide](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md) distinguishes engine and dataset licences. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) leaves other people's privacy and publicity rights unaffected. Separate releases for each performer and every prompt have not been established. Private use is a product restriction, not a guarantee of permissions. |

No microphone, URL, reference clip, external voice embedding or training endpoint is accepted by the library. A changed registry or mismatched file stops the affected operation. Text is sent to the local helper or Studio loopback server for inference. The app does not upload manuscripts or save blind test answers. Google Docs and OS folder sync are separate services. Exported files are ordinary files that can be copied, so choose the location carefully.

## Installation and checks

On this computer the package is under `H:\Frameforge\audio\spindle40`. On another Windows x64 machine with the Reader audio environment, run **Setup Reader.cmd** and **Setup Neural Library.cmd**. The latter uses the audio environment's Python, pip, curl and installed ONNX Runtime. Installation needs internet access to fetch the pinned wheels, models, configurations and cards. Synthesis needs no external network. The installer validates hashes in a staging directory before installing. An existing installation is checked in place. For a failed check, preserve the original directory for review and restore the verified package. The installer never overwrites an existing library.

Use the Reader audio interpreter for `tests/policy40.py`. The browser integration command is `node tests/neural28.cjs --library40 --exports` with Playwright, Chromium, FFmpeg, the registered local helper and adjacent Studio installation. It uses a synthetic Docs page, isolated Chrome profile, local Studio server and temporary export directory. It does not open a personal document.
