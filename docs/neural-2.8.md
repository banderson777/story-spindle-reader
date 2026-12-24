# Independent Neural Speech Laboratory · Voice Designer 2.8

Reader 4.8.1 · Windows · 23 December 2026

[Open the neural designer](../extension/neural.html) · [Hear the MP3 comparison](neural-2.8-demo.mp3) · [Natural 2.7](natural-2.7.md) · [Classic 2.6](independent-2.6.md)

The preview plays Reed asking the same question in Natural 2.7 and Neural 2.8, then Fern expressing relief and surprise. All four clips are synthetic. Neural 2.8 is an experimental controller for the existing independent synthesizer. You may hear subtle changes in timing, consonants and tone. Expect electronic voices and occasional pronunciation errors.

## Export from Google Docs

1. Open `chrome://extensions`, reload **Story Spindle Reader** and check for **4.8.1**. Refresh any open Google Docs tabs. Save open Studio work before restarting its server and refreshing the page.
2. Select the desired text or position the cursor at the start of the reading. Press **Alt+R**. Choose **Strict** for the independent voices or **Standard** for the existing local Kokoro stock voices.
3. Choose a voice and speed. Click **Export audio · MP3 or WAV** in Reader. This opens a local extension tab with a snapshot of the loaded text. You do not need to play it first. Export re-renders the passage. Phrasing and pauses may differ from live playback.
4. Check the first lines. **Load whole tab** captures the entire active Google Docs tab and can move the cursor to its start. For a changed passage, return to Docs, use **Read from here** and reopen the export. Separate document tabs are not combined.
5. Select **All loaded text**, **One chapter**, **Selected chapters · one file** or **Separate file per chapter**. A chapter starts at a recognized short heading such as Chapter One, Part 2, Prologue, Epilogue or a Markdown heading. Text preceding the first heading is Opening. Load the whole tab first to include material before the cursor. A chapter dropdown appears for One chapter.
6. To cast a script, check **Assign separate voices to dialogue**. Review the speaker list. A name followed by a colon at the beginning of a script line is treated as a speaker label. Quoted dialogue also uses simple attribution rules. Unknown groups unassigned lines. Use explicit labels when inference is uncertain. Unchanged assignments follow the narrator. Use the older Full Cast workspace for its detailed scene and attribution corrections.
7. Under **Save to**, click **Change folder**, select a writable local folder and confirm. The displayed path updates. Select a filename prefix and format, review the rights statement, then select **Export audio**. The path of each completed file is listed. Keep the accompanying credits text with each recording.
8. Cancel during rendering to discard the current unfinished track. Completed chapters remain saved. The final encoding step must finish. Leave the document and export tabs open during export.

### Combine a chapter range

Choose **Selected chapters · one file** and enter `1-3, 6` for chapters 1, 2, 3 and 6 in one MP3 or WAV. Open **Show chapter numbers and titles** to check the highlighted entries. Numbers follow the loaded list, starting at 1. An Opening, Prologue or Part heading counts as an entry, so check the list before exporting. Repeated chapters are included once in manuscript order. Use **Load whole tab** first to include chapters before the cursor.

A single number, a range or a comma-separated mixture works. For example, `6, 1-3, 2` produces the same file contents as `1-3, 6`. Empty entries, backwards ranges and numbers outside the list block export. Correct the field, review the preview and confirm the export again. Loading a different manuscript clears the range. You can also use this option in Storyteller and Full Cast under **Export audiobook**.

### Where files go

The initial folder is `%USERPROFILE%\Music\Story Spindle Reader`, unless configured with `STORY_READER_EXPORTS`. **Use default folder** restores that location. **Change folder** remembers one folder across Chrome profiles on the same Windows account and local Studio when they share the same Reader data directory. The setting is stored in `%LOCALAPPDATA%\StorySpindleReader\export-folder.json` or the directory configured by `STORY_READER_HOME`.

The application uses the Windows folder picker. Cancelling leaves the preference alone. Choose a non-synced local drive. Mapped network shares are rejected. Local folders managed by a cloud sync service can still be uploaded by that service. If the destination changes during rendering, review it and export again. Export never moves existing audio to a newly selected folder.

The Reader audiobook editor has the same folder controls under **Export audiobook**. Existing **Save WAV**, **Save design**, scorecard, training report and other browser downloads continue to follow the browser's download settings.

| Format | Output |
| --- | --- |
| MP3 · 128 kbps | Mono 24 kHz for everyday listening |
| MP3 · 192 or 320 kbps | Mono 48 kHz, resampled for encoding |
| WAV · 24 kHz | Mono 16-bit independent source rate |
| WAV · 48 kHz / 24-bit | Resampled production copy |

Higher rates cannot restore missing detail. Use separate chapter files for very long books. The new exporter limits the temporary source WAV to about 24 hours, or about 8 hours for a 48 kHz master. Allow roughly 173 MB per hour for temporary source audio plus space for conversion and final files.

### Other ways to export

- **Chrome** — Open Reader Options, then **Independent cast & MP3 export**. Paste original English text and click **Load text**.
- **Local Studio** — Open Designer or AI Voice Actor, then **Independent cast & MP3 export**. The local Studio server sends generated PCM blocks to its local encoder. No internet service is involved. The separate legacy scene editor retains its browser WAV workflow.
- **Standalone disk page** — Open the neural designer directly to train, listen, save WAVs and download numerical designs. Use Chrome's installed extension or local Studio for direct MP3 and folder access. The Windows helper and FFmpeg must be available. The folder picker uses the installed Python runtime's Tk support.

A saved design can be added to the independent export voice list. Older numerical designs imported in this window are upgraded to Neural 2.8 using defaults for missing controls. To hear the earlier engine, use its preset or select the original design in Reader before opening export.

## Training and listening

In **Independent Neural Laboratory 2.8**, choose an original example, confirm the input rights, generate speech and play it. Use **Neural enhancement** for the new controls. Setting **Neural refinement** to zero reproduces the Natural 2.7 waveform for identical base settings. Use **Save design** to capture the 52 numbers, direction and training pass count. Select **Use in Google Docs** from the installed extension and refresh Docs to make this the Reader design. Reader has its own speed control. Pronunciation overrides are local to the editor.

### Eight components

| Part | What this implementation does |
| --- | --- |
| 1. Synthetic training | Generates 2,560 numerical English speech plans from 20 built-in lines. The last four lines are reserved for validation across randomized voices, speeds and directions. Four sampled sound events per plan give 8,192 training and 2,048 validation examples. There are no recordings in the corpus. |
| 2. Neural controller | Trains a small network from seeded initial weights in JavaScript on the local CPU. Sixteen inputs feed 18 hidden units and six outputs. It predicts corrections to speech controls. The waveform still comes from the mathematical synthesizer. |
| 3. Enhancement | Adjusts harmonic balance, low-frequency weight, high-frequency energy and amplitude. |
| 4. Pronunciation | Uses neighbouring sounds to adjust articulation, duration, air and joins. The independent English rules and pronunciation editor still determine which sounds to speak. |
| 5. Prosody | Changes pitch contours, emphasis, pause duration and sound timing within bounded ranges. |
| 6. Emotional preferences | Optional pairwise learning uses your chosen numerical settings and rating differences. Preferences are separate for each voice and primary mood, including Auto. It does not train on audio. |
| 7. Performance critic | Reports abrupt joins, high-frequency edge energy, repeated timing, clipping, pace, breath counts and pronunciation guesses. Listen and rate emotional fit and comfort yourself. These signal checks do not establish human quality or emotional accuracy. |
| 8. Integration | Supports independent reading, numerical presets, local dialogue casting, chapter export and selectable destinations in Chrome and local Studio. |

The baseline uses four training passes. **Train 4 more passes** tries another four, up to 32. A candidate becomes active only if its mean squared error falls on the held-out sound events. This measures agreement with authored targets. It does not measure similarity to people or to Kokoro. Validation data is reused for checkpoint selection. It is not an independent human listening study.

**Save training report** records the recipe, pass count, objective, validation figures, register hash and checkpoint history. Checkpoints are reproducible instructions consisting of the built-in training recipe and saved pass counts. Weights are rebuilt locally on demand. No external weight import is available. **Roll back** returns to the preceding checkpoint. **Delete local checkpoint** removes saved history and clears the in-memory network. The default recipe is available on the next render. Saved designs and preference profiles remain separate. Browser profile, page origin and local storage availability affect persistence.

### The 12 new sliders

| Control | Effect |
| --- | --- |
| Neural refinement | Blends the enhancement controls into the base speech plan. Zero bypasses the entire enhancement. |
| Robotic suppression | Adds small variations and reduces midrange buzz. |
| Harmonic smoothing | Softens upper-frequency edges. |
| Resonance depth | Changes lower-frequency weight and warmth. |
| Vocal softness | Adjusts onset gentleness and spectral tilt. |
| Consonant clarity | Adjusts consonant levels and articulation. |
| Vowel richness | Adjusts vowel body and vocal source balance. |
| Transition smoothing | Connects adjacent pitch and articulation targets. |
| Breath realism | Adjusts air, duration and breath cue intensity. |
| Emotional subtlety | Moderates the predicted pitch and pressure changes. |
| Organic variation | Introduces reproducible variations in pitch and timing. |
| Narration comfort | Adjusts treble, sound duration and pause length. |

### Learning from your preferences

Select **Naturalness Laboratory → Tune my design**, approve an original passage up to 600 characters and prepare three blind takes. Play each in full. Rate the takes if desired. Check **Remember my chosen tuning** before **Use this take** to update a local preference profile. The profile stores 12 enhancement values, 12 numerical preference weights and a count. Ratings influence the update but are not individually retained. Use **Apply preferences** to recall it or **Forget this voice and mood** to discard it. The base network's training data never changes.

Compare with Natural 2.7, Classic 2.6 or the other presets. For George and Isabella, use the separate licensed benchmark in Chrome or Studio. You can load a numerical 2.8 design there. The two stock voices are listening references only. That page has no preference writer or audio export.

## Rights and safeguards

> **WARNING — Never clone a human voice from the internet.** Do not use downloads, file imports, streams, calls, replays, virtual inputs, audiobooks, impersonations or remote speakers as human cloning sources. Only the separate legacy cloning tool may use a physically present speaker recorded live through a local physical microphone, with informed, explicit, documented consent for recording, cloning, storage, transformation and every intended use. Stop if consent or source is uncertain or permission is withdrawn. Do not clone anyone if personal data is prohibited.

Do not supply copyrighted, proprietary, confidential or third-party personal material, performances or recordings. Use original, unprotected text. Respect authors, performers, narrators, artists and publishers. Neither an input confirmation nor a checksum proves rights or consent. Avoid impersonation and false endorsement.

Independent training uses no internet material, pretrained speech weights, user text, benchmark audio or performer recordings. The independent laboratory has no connection to a speech service or microphone. The pinned [source register](../extension/register26.js) still covers the same underlying sources. Reports distinguish the locally trained 2.8 controller. Standard remains a separate stock Kokoro workflow with [documented licences, credits and evidence gaps](kokoro-credits.md). The older tools can use other models and retain their own safeguards.

Google Docs itself remains online. The local exporter does not change Google, OneDrive or browser sync settings. Keep the machine, application files, output folder and helper under your control. A credits file describes the selected source and input PCM checksum in the new exporter. A converted MP3 has different bytes.

## Verification

Use `node tests/controller28.cjs` for the controller and `python -B tests/output28.py` on Windows with FFmpeg and FFprobe for real file conversion and simulated folder choices. With Playwright Chromium, the registered Reader helper and the adjacent Studio integration, `node tests/neural28.cjs` tests the editor, blind comparisons, a simulated Docs page and a temporary local Studio session. Add `--exports` for a shorter export-only run.
