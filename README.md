# Story Spindle Reader 6.1.0 and Voice Designer 4.1

**Story Spindle Reader is a Chrome extension for Windows that reads Google Docs aloud.** Click where you want to start, or highlight just the lines you want to hear. Listen for awkward phrasing as you revise, give characters different voices, or save selected chapters as an MP3 or WAV. Set up Reader once per Chrome profile. There’s no script to install in each document.

**Voice Designer** lets you compare different readings of the same line, adjust pitch and pace, and save a voice for a character. Your computer generates the speech using separately installed voice models. Google Docs still handles your document.

[First reading](#your-first-reading) · [Windows setup](#windows-setup-from-source) · [Choose a mode](#choose-a-mode) · [Export chapters](#export-selected-chapters) · [Voice Designer guide](docs/voice-designer.md) · [License](#license)

## Disclaimer

Note that this project has been wholly created by AI. AI can make mistakes, come to incorrect conclusions, have hallucinations, be poisoned with bad data, etc., and its results need human validation and verification. This platform is an experiment, and available for entertainment purposes only, and in no way claims to be accurate in its findings, uses, tests, evaluations, or in any other respect. Additionally, it may not be secure, and so should not be used to hold proprietary data. It may, perhaps, serve as a somewhat useful way to explore ideas, can be freely forked to create more useful platforms, etc. under the Apache 2.0 license. Use of any publicly available voices should be verified by users as openly available and adherence to any 3rd party licenses is the responsibility of each user.

> [!WARNING]
> Never clone a voice from the internet. Read the [voice and recording rules](#voice-and-recording-rules) before using a manuscript or recording anyone.

## Your first reading

**New to Story Spindle?** Follow [Windows setup](#windows-setup-from-source) first. The Chrome extension needs a local speech engine. You can try a basic reading without installing Story Spindle Studio.

1. Open a blank Google Doc and type “The train had already left. Why was the station clock still ticking?”
2. Highlight the second sentence and press **Alt+R** or click the **Story Spindle Reader** extension icon.
3. Choose **Standard**, select an **English voice** and press **Play**. You should hear just the question.
4. Click before the first sentence, choose **Read from here** and press **Play** to hear both sentences. Use **Read from here** again after editing.

If Reader can’t find the text, click inside a body paragraph and try highlighting a few words. The document must allow copying.

## Choose a mode

| What you want to do | What to try |
| --- | --- |
| Catch a missing word or an awkward sentence | Use **Standard**. Slow the reading down, then replay the passage after editing. |
| Hear how a scene flows with one narrator | Choose **Storyteller**. Compare a quiet reading with a more dramatic one. |
| Check who’s speaking in a conversation | Choose **Full Cast**. Give the narrator and each character a voice, then correct any lines assigned to the wrong speaker. |
| Try different voices for a character | Open **Voice Designer** in the studio tab. Adjust pitch, pace or tone and compare the same line before saving a preset. |
| Experiment without third-party voice data | Choose **Strict** to hear Story Spindle’s independent synthetic voices. |
| Compare British and US voices | Choose **Neural Library · UK & US** and start with **Original**. The installed stock voices are for private listening only. |
| Listen to a draft away from your desk | Choose **Export audio · MP3 or WAV**. You can save a single chapter, a range or a whole document tab. |

Start in **Standard** to open **Storyteller** or **Full Cast**. Both open a new Chrome tab. Expressive narration uses VoxCPM2 and has [additional requirements](#requirements-and-limits). The separate Story Spindle Studio application is optional.

In **Standard**, use **English voice** to choose from 20 US and 8 UK Kokoro voices. The original four British voices appear first. You can pause, skip, rewind or change the speed from 0.7× to 1.5×. Drag the green header to move the panel. To return to Standard from the studio, stop playback and switch back to your document tab.

## Export selected chapters

To listen to chapters 1, 2, 3 and 6 in a single file, follow these steps.

1. Open Reader with **Alt+R** and choose **Export audio · MP3 or WAV**. In Storyteller or Full Cast, choose **Export audiobook**.
2. Choose **Load whole tab** if you need chapters before the cursor. This can move the cursor to the beginning of the document.
3. Choose **Selected chapters · one file** and enter `1-3, 6`.
4. Open **Show chapter numbers and titles** to check the selection. The first entry is number 1, so an opening, prologue or part heading can shift the numbers. Repeated chapters appear once, in manuscript order.
5. Choose MP3 or WAV and check the destination. In direct export, use **Change folder** to save somewhere else. Review the permissions and confirm the export. Changing the chapter range in direct export clears your previous approval.

For separate files or a cast recording, see [Make an audiobook](#make-an-audiobook).

## Windows setup from source

Reader needs an existing local audio environment. Set `FRAMEFORGE_AUDIO_ROOT` to its folder (default `H:\Frameforge\audio`). Setup checks for `venv\Scripts\python.exe`, `kokoro-v1.0.onnx` and `voices-v1.0.bin`. See the [Kokoro credits and verification notes](docs/kokoro-credits.md). MP3 encoding requires the local FFmpeg installation. Studio integration is optional and requires a separate local Studio installation.

This source checkout excludes model downloads, local settings, personal exports, voice reference files, and older screenshots and listening sessions. Historical guides and tests may refer to those local files. Features that depend on the original voice collection require those assets. The three included audio examples come from the independent numerical speech engines.

1. Choose a permanent folder for the project. Run **Setup Reader.cmd** from that folder to register the local speech helper.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the **extension** folder inside the project.
4. Refresh any open Google Docs tabs and [try your first reading](#your-first-reading).

If Story Spindle Studio was already running during the upgrade, finish active work, restart its local server and refresh the browser. The Studio integration is installed in this workspace. See the [Voice Designer guide](docs/voice-designer.md) for voice auditions and casting.

## Upgrade

1. Open `chrome://extensions`, find **Story Spindle Reader**, and click its circular **Reload** button. Verify **6.1.0**.
2. Refresh your open Google Docs tabs. Keep this project and the registered helper together. The extension ID and native registration are unchanged from v2.
3. Click in a body paragraph or highlight a passage. Use the extension icon or **Alt+R**. If needed, set the shortcut at `chrome://extensions/shortcuts`.

## Using another account

- **Switching Google accounts in one Chrome profile** — Refresh the Docs tab. The extension is already installed for that browser profile.
- **Another Chrome profile on the same Windows login** — Switch profiles, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select this project's **extension** folder. Pin Story Spindle Reader in the Extensions menu and refresh Docs. Press **Alt+R**. Use **Reload** if Reader already appears there.
- **Another Windows login** — Make the project and audio models accessible to that login. Use a writable copy of the entire project for that user, with the audio installation at `H:\Frameforge\audio` or set `FRAMEFORGE_AUDIO_ROOT`. Sign into that Windows account, run **Setup Reader.cmd** from its copy and follow the Chrome steps above. Registration uses the current user's registry.

Chrome profiles keep separate Reader settings, book notes and casting. Profiles on the same Windows login share local voices, recordings, accents, performances, cache and exported files by default. Chrome Sync does not install the native helper.

## Make an audiobook

1. Choose **Storyteller** or **Full Cast**. The new studio tab receives the same cursor or selection snapshot. For an entire book, click **Load whole tab**. This selects all in the original Docs editor and can move the cursor to the beginning. If a manuscript spans multiple Docs tabs, open one combined UTF-8 TXT or Markdown file instead. You can also start from the quick-start page’s studio link.
2. Choose a narrator and delivery style. **Custom** accepts written direction. Expression ranges from neutral to dramatic. For expressive voices, retain VoxCPM2 and **Direct scenes with local Gemma AI**. Start with a few lines. A cold start and the first chapter can take several minutes.
3. **Analyze manuscript** directs every loaded chapter, including those before the current reading position. For quicker playback, press Play directly. Automatic direction starts with the current chapter and advances chapter by chapter. Untick automatic direction to use the stored notes and your own cues. **Kokoro draft** skips expressive direction and substitutes standard presets for custom voices.
4. In **Full Cast**, check the character count and assign voices. Expand character names to edit profiles or aliases, merge entries or remove false positives. Add missing characters manually. The narrator is separate. AI profiles and attributions are estimates. Check the **Needs review** filter and the other dialogue too. Change the speaker dropdown or delivery note for any passage. Those corrections take priority on subsequent analysis of the same scene.
5. Click a passage or choose a chapter and press **Play**. The studio prepares the next line while the current one plays. Pause and resume with the same control. Stop waits for an in-flight inference to finish. Use the arrows while stopped. Audio generation can be slower than real time. Cached lines play back faster.
6. Choose **Selected chapters · one file** for a range such as `1-3, 6`, **Current chapter**, **All loaded chapters** or **Separate file per chapter**. Select MP3 or WAV. The range is independent of playback position. Files go to the selected folder with unique names. The default is `%USERPROFILE%\Music\Story Spindle Reader`. The exporter assembles mono 24 kHz PCM on disk and converts MP3 at 128, 192 or 320 kbps. Keep temporary disk space free, roughly 173 MB per hour for the WAV plus output space. Use chapter exports for very long books.

## Voice and recording rules

> [!WARNING]
> **STRICT RULE — Never clone a human voice from the internet. Only live, locally recorded human voices may be cloned.**
>
> Do not use any copyrighted or proprietary information, text, artwork, data, voices, performances or recordings. This rule protects authors, narrators, publishers, artists, performers and other rights holders. It applies to every input, including training, reference audio, scripts, testing and publication. Free access, a licence or a local copy does not override this rule. Do not use other people's personal information.
>
> Record only a physically present, informed speaker using a physical microphone on this computer. Get explicit documented consent for recording, cloning, modification, storage and every intended use before recording. Use spontaneous, unprotected speech without names, private details, music or bystanders. Never use a download, stream, remote call, audiobook, replay, virtual cable, imitation or third-party sample, even for a supporting clip. Never impersonate anyone. If any right, source or consent is uncertain or withdrawn, stop and do not use or distribute the material.
>
> A voice can identify a person. If no personal data may be processed, do not record or clone anyone. Use Independent for English speech or the isolated performance lab for synthetic syllables. This rule overrides all earlier examples and screenshots.

## Voices and Story Spindle Studio

The expressive engine uses a short Kokoro sample as a reference for each built-in voice. Its performance and accent can vary. **Classic storyteller** follows the selected voice on new books. Existing book styles are preserved. If a saved book still has **Classic British storyteller** selected, change the style to **Classic storyteller** to follow its international cast.

- **Open Voice Designer** to shape a preset, [record a consenting speaker live](docs/voice-designer.md#clone-a-voice), or modify a saved voice with 24 controls. Compare up to three auditions with an unmodified clone and save variations in a shared voice family. **Quick audition from text** retains the earlier single-take workflow. **Design from description** in a character row also accepts an individual description.
- **Refresh Studio voices** reads character voice assets and character direction from the local Studio film bible. It checks `H:\Frameforge\studio` and the sibling Studio project’s `.frameforge` folder. Set `STORY_SPINDLE_DATA` to specify a different primary data folder. Only use verified local microphone captures for human cloning.
- In Studio, choose **Sound studio → Dialogue**, select a character, then choose **Load library** and **Preview**. Use **Cast for** to save a project copy for that character. With no character selected, the recording can be added to the media library. Reader can run without Studio.

Open **Voice Designer → International voices** to [browse the collection](docs/voice-designer.md#international-voices). **Add & modify** creates a local voice family. Choose **Analyze voice** for slider estimates and optional accent suggestions. Acoustic profiling works without Ollama.

## Local processing and storage

Chrome temporarily asks the editor for a plain-text copy in memory. The system clipboard is untouched. The extension stores Standard preferences and studio settings, cast profiles, aliases, analysis and manual corrections in Chrome local storage. Book identity uses the Google document ID or local filename. Use distinct filenames for different local books. Scene notes are matched by the hash of the passage group. Changes can invalidate corrections for that group. Reopen changed text and run analysis again. Previously seen characters stay available until you remove them. **Forget book settings** removes this book’s settings and notes.

The studio sends bounded groups of numbered passages to the local Ollama API. AI output supplies metadata, never replacement manuscript text. The extension releases its Gemma model before loading VoxCPM2. One reader studio holds the GPU at a time. Stop and close the other studio or let its two-minute idle timer release the model. Keep external GPU workloads in mind on an 8 GB card.

Generated line audio is cached under `%LOCALAPPDATA%\StorySpindleReader\Cache` with a soft 1.5 GB limit. **Clear rendered audio** removes the shared cache. Saved references live in the adjacent **Voices** folder. These files and exports can contain your manuscript or voice recordings. They remain until deleted separately. No external AI endpoint is configured.

## Requirements and limits

- Standard uses `H:\Frameforge\audio\venv\Scripts\python.exe` with kokoro-onnx, `kokoro-v1.0.onnx` and `voices-v1.0.bin`. Expressive mode additionally uses `voice-env\Scripts\python.exe` with VoxCPM2, PyTorch and soundfile, the local `VoxCPM2` model folder, and FFmpeg on PATH. Set the Windows user environment variable `FRAMEFORGE_AUDIO_ROOT` for a different audio folder and restart Chrome.
- Automatic analysis requires Ollama with `gemma4:e4b` at `127.0.0.1:11434`. To troubleshoot, check `ollama list` and that Ollama is running. Keep the local drive connected. Close and reopen the studio tab if the helper disconnects.
- Text capture depends on Docs editor behaviour and copy permissions. Tables can limit selections. Comments, published previews, image-only material and other document tabs are outside automatic capture. A heading such as “Chapter One”, “Part 2”, “Prologue”, “Epilogue” or a Markdown heading starts a new chapter. Conventional curly or straight quoted dialogue works best. Unquoted dialogue, nested quotations and speaker changes across scene boundaries may need correction.
- Uninstall the extension in Chrome. To unregister before moving or removing the project run `powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\native\register.ps1 -Remove` in this folder. The helper uses the per-user registry entry `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.storyspindle.reader`. The Studio installation is independent.

## License

Story Spindle's original code and documentation are licensed under the [Apache License, Version 2.0](LICENSE) (`Apache-2.0`). You may use, modify, fork and redistribute them under its terms. The software is provided “AS IS”, without warranties or conditions of any kind, subject to applicable law. The entertainment disclaimer describes the project's intended use and adds no restrictions to the license.

Third-party software, voices, models, recordings and datasets retain their own licenses. The project license grants no rights to a performer's voice or identity. Before using or publishing audio, verify the applicable permissions, attribution requirements and commercial-use terms.

## Voice Designer reference

[Voice Designer guide](docs/voice-designer.md) · [British voices and rights](docs/british-4.1.md) · [Performance tools](#professional-performance-learning) · [Voice quality](#voice-quality) · [Accents](#accent-library)

## British Neural Voices & Commercial Rights Manager · 4.1

Reload Reader **6.1.0** at `chrome://extensions` and refresh Docs. The pop-up shows **v6.1** at bottom right. Select **Neural Library · UK & US**. Choose **Original** for unmodified playback, or open **Neural Voice Library 4.1** for blind comparison, casting and permission checks. In local Studio, save work, restart the server and open **Sound studio → Neural Library**.

The optional UK packages provide one Northern English male voice and 28 Southern English female speaker profiles. **Stock voices are for private listening only under the current review.** No commercial or publication approvals are included. The desktop reviewer uses **Manage Voice Rights.cmd**. Use Strict for speech without third-party voice data.

[British voice setup, commissioned recording and rights checks](docs/british-4.1.md)

### US library · 4.0

Joe and Mike are optional third-party US English voices for private local listening only. The model cards report CC0 speech datasets. Individual releases and complete prompt rights remain unverified. Do not publish, redistribute, impersonate, clone, train on or commercially exploit these voices or their output. Keep Strict mode for work that excludes third-party speech.

[Installation, listening tests, source audit and exports](docs/neural-library-4.0.md)

## Acoustic Reconstruction & Speech Clarity · 3.5

[Open Voice Designer 3.5](extension/voice35.html) · [Naturalness Laboratory 4.0](extension/voice35.html#lab) · [Listening guide and source details](docs/clarity-3.5.md)

Rowan remains available for compatibility. Development of that voice is paused following intelligibility problems. Try the original example, confirm the text rights and audition it. Use **Hidden phrases · transcription** to check what you can understand without seeing the words. All 12 presets and 132 controls remain available. The voice is still synthetic.

Reload **Reader 6.1.0** at `chrome://extensions` and refresh open Docs tabs. In Strict mode choose **Rowan · Crystal Clear 3.5** or save the exact designer settings with **Use in Google Docs** and select **My design**. Restart local Studio after saving work. Previous numerical designs load as **Legacy** until you choose a Resonance base and a new treatment. No stock voice or recording is used in this engine.

## Context-Aware Speech & Natural Phrasing · 3.4

[Open Voice Designer 3.4](extension/voice34.html) · [Compare 3.4 and 3.3](extension/voice34.html#lab) · [Listening guide and provenance](docs/phrasing-3.4.md)

Reload **Reader 6.1.0**, refresh Docs and restart local Studio after saving your work. Choose **Rowan → Neural Master → Studio Resonance → Auto**. Try the original question and answer. Open the pronunciation editor to change a single occurrence. The 16 new controls bring the total to 132. Older designs load with the director off. Choose Auto to enable the new layer.

## Natural Resonance & Harmonic Refinement · 3.3

[Open Voice Designer 3.3](extension/voice33.html) · [Five-way listening trial](extension/voice33.html#lab) · [Listening guide, evaluation and source register](docs/resonance-3.3.md)

Start with **Rowan → Neural Master → Studio Resonance**. Compare it with Studio Clean, Neural Studio, Smooth Resonance and Natural Resonance. The designer adds 16 harmonic controls for a total of 116, measured vowel pitch and per-voice calibration. The compact neural models were trained locally on original synthetic exercises. Human recordings, licensed benchmarks and manuscripts are excluded.

Reload Reader **6.1.0**, refresh Docs tabs and restart the local Studio server after saving your work. **Use in Google Docs** stores the current numerical design in this Chrome profile. For a direct high-rate file choose **Save 48 kHz WAV** after reviewing a Studio Resonance take.

## Independent Neural Voice Synthesis · 3.2

[Open Voice Designer 3.2](extension/voice32.html) · [Blind listening trial](extension/voice32.html#lab) · [Model, privacy and listening guide](docs/independent-3.2.md)

Start with **Rowan → Neural Master → Neural Studio**. The new 48 kHz voice source, learned phrasing and 16 advanced controls are experimental. Compare Original, Studio Clean, Neural Natural and Neural Studio before choosing a default. Studio Clean remains available. Use **Save 48 kHz WAV** on a reviewed Neural Studio take for direct high-rate output.

Reload Reader **6.1.0**, refresh open Docs tabs and restart the local Studio server after saving any work. Use **Use in Google Docs** to save an independent design to your Chrome profile. Training uses only original procedural exercises. The separate licensed voices are excluded.

## Voice Purity & Acoustic Restoration · 3.1

[Open Voice Designer 3.1](extension/voice31.html) · [Compare treatments](extension/voice31.html#lab) · [Listening guide, measurements and source safeguards](docs/purity-3.1.md)

Try **Rowan** in **Neural Master**. New designs start on **Clean**. **Studio Clean** adds selective consonant regeneration and spike repair. **Original** keeps the 3.0 signal and is selected for older imported designs. Click a cue under **Artifact check** to hear the sound in context. Choose **Compare all three acoustic treatments** in the laboratory to hear a shuffled, level-matched set.

Use **Save design** for Studio or **Use in Google Docs** for Reader. After updating, reload the extension and refresh your Docs tabs. Save your Studio work before restarting its local server. Independent training uses only fixed synthetic exercises. No user recordings, manuscripts, benchmark voices or downloaded weights enter the new model.

## Independent Neural Waveform Synthesis · 3.0

[Open Waveform 3.0](extension/voice30.html) · [Naturalness Laboratory 3.0](extension/voice30.html#lab) · [Waveform guide and source safeguards](docs/waveform-3.0.md)

Choose **Neural** or **Neural Master** to try the new waveform engine with all twelve presets and 84 controls. **Natural** retains 2.9 synthesis. **Classic** uses the original 24 controls. Under **Naturalness Laboratory 3.0**, try a two-way blind comparison with 2.9 or a three-way comparison including Master. The independent engine learns sample corrections only from its own numerical speech exercises.

**Use in Google Docs** saves the mode and settings in your current Chrome profile. For Studio, restart the local server after saving your work. Select **Independent Waveform 3.0** or bring a saved 3.0 design into **Cast & MP3 export**. Keep personal exports outside synced folders.

## Independent Natural Voice · 2.9

[Open Voice Designer 2.9](extension/voice29.html) · [Naturalness Laboratory 2.0](extension/voice29.html#lab) · [Setup, tuning and safeguards](docs/natural-2.9.md)

Try **Rowan** for warm narration or **Elowen** for a gentle story. Select **Use original example**, review the source, then **Generate speech** and **Play**. The independent engine offers 12 presets, 68 voice controls and two local controllers trained on original numerical exercises. Save a design to use in Chrome or local Studio. The earlier independent engines remain available.

To compare releases, choose **My design vs. Neural 2.8** in the laboratory. Listen to both takes and rate them before revealing the versions. No recording or benchmark enters independent training.

## Independent Neural Speech Laboratory · 2.8

[Open Neural 2.8](extension/neural.html) · [Hear the MP3 comparison](docs/neural-2.8-demo.mp3) · [Read the export and training guide](docs/neural-2.8.md)

**Save a reading** — After reloading the Chrome extension and refreshing Docs, highlight text or position the cursor, press **Alt+R** and choose **Export audio · MP3 or WAV**. Choose **Change folder** under **Save to**. The local Windows folder picker remembers your choice for Reader and independent Studio exports. **Use default folder** restores the configured default. Confirm the source and select **Export audio**. Choose a non-synced local folder for private work.

**Strict** also includes Neural 2.8 with 52 controls. Its local controller learns from synthetic numerical speech plans made by Story Spindle. Natural 2.7 and Classic 2.6 remain available for synthesis without a neural network. Standard uses the existing licensed Kokoro exception. Never use a benchmark or human recording to train the independent engine.

## Natural Speech & Expression · 2.7

[Open the independent designer](extension/natural.html) · [Listen to the comparison](docs/natural-2.7-demo.wav) · [Read the guide](docs/natural-2.7.md)

Choose **Natural 2.7** from the neural laboratory navigation. Try the original example with Reed, Fern, Flint or Wren. The new engine has 40 controls and can mix two emotions. The separate **Classic 2.6** page still runs your earlier designs.

Use **Naturalness Laboratory → Tune my design** to compare three blind takes. Saving preferences is optional. The separate licensed George and Isabella benchmark supports listening and personal ratings only. Strict mode accepts no third-party speech models or recordings.

## Independent Voice Engine · 2.6

[Open Independent](extension/independent.html) · [Listen to the four voices](docs/independent-2.6-demo.wav) · [Guide and safeguards](docs/independent-2.6.md) · [Kokoro credits](docs/kokoro-credits.md)

**Strict** generates English speech from equations. Choose **Strict** in Google Docs or **Independent engine** in the Designer. The four voices sound electronic. Commercial narration with a stock voice is a separate decision.

**Narrow model exception** — The reviewed Kokoro v1.0 weights and stock voice pack are available under **Licensed Kokoro**. This exception covers only the listed files and voices. It never authorizes copying a script, collecting recordings, learning from internet voices or imitating a performer. The publisher also reports synthetic training audio from closed services. Individual performer releases remain unverified. Use Strict when complete independence from third-party training material is required.

The older tools below remain available outside Strict. Prior descriptions of their operation are not a rights clearance.

## Human Performance Intelligence · 2.5

[Open the isolated performance lab](extension/rehearsal.html) directly in Chrome. It needs no extension, account, voice model, recording or manuscript. See [the v2.5 guide](docs/performance-2.5.md). Basis Global Emotions is excluded.


Read a Google Doc or produce a locally narrated audiobook on Windows. No companion script, Drive API key or external speech service is required.

## Professional Performance Learning

Open **Voice Designer → AI Voice Actor → Professional Performance Learning**. The [v2.4 guide](docs/voice-designer.md#professional-performance-learning) covers permissions, local training, model history and blind comparisons. Start with the [original acting curriculum](docs/acting-curriculum-v2.4.csv). Learning is off by default. No performances are included in the training register.

## Human Performance Engine

In **Voice Designer → AI Voice Actor**, load a scene, choose **Human Conversation** under **Human Performance Engine**, then **Direct full cast**. Assign speakers and press **Play**. Choose **Off** to retain the previous workflow. Read the [v2.3 guide](docs/voice-designer.md#human-performance-engine) for the four profiles, reference transfer, engine comparison and blind listening tests.

## AI Emotional Performance Critic

See [the v2.2 guide](docs/voice-designer.md#ai-emotional-performance-critic) for the library, emotional timeline, review levels, local training and the 100-scene benchmark.

Open **Voice Designer → AI Voice Actor**, set **Evaluation level** to **Professional**, then select **Try example → Load scene → Direct full cast**. Select a line and expand **Performance critic & takes → Compare takes**. The Standard level retains the previous critic. WavLM is installed on this PC. Only a new installation needs the optional [model setup script](Setup%20Emotional%20Critic.ps1).

## AI Voice Actor

Open **Voice Designer → AI Voice Actor**. Choose **Natural Actor** for a new scene, **Quick Read** for proofreading or **Director’s Cut** to review each rendered line automatically. **Classic** keeps the earlier performance workflow available.

[Read the 2.1 guide](docs/voice-designer.md#emotional-intelligence-and-natural-acting) for character profiles, acting controls, interrupted dialogue, the performance critic and optional feedback.

[Open the guide](docs/voice-designer.md#ai-voice-actor) for casting, timing and Studio instructions.

1. Open **Voice Designer → AI Voice Actor → Try example → Load scene**. For Google Docs, open **Full Cast** from Reader with a passage selected or the cursor in the text.
2. Select **Direct full cast**. Assign voices under **Cast**, then check **Needs review** in the performance script. The local director suggests each speaker’s delivery and pauses.
3. Select **Time performances** to render the range. Filter the timeline by character, jump between turns, and save a JSON cue sheet or WebVTT captions alongside the matching WAV.

## Voice identity and natural performance

[Read the guide](docs/voice-designer.md#voice-identity-and-natural-performance).

Open **Emotion & Performance Director → Voice identity & natural performance** to lock a voice, adjust ten speech controls, capture the delivery of a line or enable extra attempts. In Reader, open **Long-form voice review** to check a chapter or a whole book and regenerate only the passages you choose.

## Advanced Cloning

[Open the cloning guide](docs/voice-designer.md#advanced-cloning).

In **Clone a voice**, record a consenting local speaker live. For an existing family, choose its verified microphone recording under **Modify a saved voice** and enable **Advanced Cloning**. Check the exact words spoken in the recording before enabling transcript guidance. Generate two or three takes, listen and save your favourite. Reader and Studio can then use the original reference for new lines. Keep the library available to both apps.

## Emotion & Performance Director

Open **Compare takes → Emotion & Performance Director**. Blend emotions, set a transition or choose **Suggest from context**. Save a named interpretation in **Shared performances** for Reader and Studio. [Read the v1.7 guide](docs/voice-designer.md#emotion--performance-director).

## Voice quality

Under **Compare takes**, select **Original**, **High Fidelity** or **Character**. Start with High Fidelity for clearer regional dialogue. Enter a sentence and hear the original **George** or **Isabella** on that line. [Read the quality guide](docs/voice-designer.md#voice-quality).

Reader and Studio pass Regional speaking speed to Kokoro directly. Choose **WAV · 48 kHz / 24-bit** to export a production copy in Reader, or download a selected take in Designer. The existing local models and libraries are sufficient.

## Regional pronunciation

Studio can now [generate new dialogue with a Regional voice](docs/voice-designer.md#regional-dialogue-in-story-spindle-studio). In **Sound studio → Character voice**, cast a shared Regional take or use **Load accents** with a Kokoro speaker or character recording. Recast any previously imported audio-only take once to bring its original map into Studio.

Open **Accent library → Learn English pronunciation**. Add a recording, review the [English pronunciation map](docs/voice-designer.md#regional-pronunciation), then audition the same character with and without the map. **Regional** uses local phoneme synthesis and, for custom voices, tone conversion. **Classic** keeps the previous expressive workflow.

The models are installed on this PC. For a new machine, run **Setup Accent Transfer.cmd** once after setting up Reader, or copy the verified `AccentTransfer` model folder into the audio installation. This optional setup downloads about 574 MB. Capture, analysis and rendering work offline.

## Accent library

Open **Voice Designer → Accent library** to [capture speech, review an accent and audition it on a character](docs/voice-designer.md#capture-and-apply-an-accent). The local library is shared by both apps. Accent profiles give the speech model editable directions, with optional listening excerpts kept separately.

## Verification

Run these commands from the project root with Node.js and Playwright’s Chrome for Testing available. Hardware tests require the local model installations. The Chrome tests use an isolated profile, local fixtures and the registered native host. The final two commands exercise real inference and can take several minutes.

```powershell
node tests/book.mjs
node tests/legacy.cjs
& 'H:\Frameforge\audio\venv\Scripts\python.exe' -B tests/native.py
node tests/chrome.cjs
& 'H:\Frameforge\audio\venv\Scripts\python.exe' -B tests/production.py
node tests/audiobook.cjs
& 'H:\Frameforge\audio\venv\Scripts\python.exe' -B tests/designer.py --render
node tests/designer.cjs --render
```
