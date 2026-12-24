# Story Spindle speech model rights audit

**23 December 2026** · Reader 4.5.0 · Voice Designer 2.5 · Studio dialogue integration

> Historical assessment under the original zero-exception rule. [Voice Designer 2.6](independent-2.6.md) adds independent English speech and a separate, limited stock Kokoro exception. The upstream evidence gaps below remain relevant.

## Decision for this installation

**No existing third-party speech model passes the stated source rule.** Keep the [standalone performance lab](../extension/rehearsal.html) as the option for work that must avoid third-party speech data. It produces synthetic syllables using equations. It cannot narrate a manuscript. I found no existing narration or cloning path that satisfies the same standard.

The rule excludes copyrighted or proprietary material even when its owner permits reuse. It also excludes personal information and human voices sourced online for cloning. This is stricter than the licence terms for many models. **A policy failure or an incomplete record does not establish infringement.** I found material risks and missing permissions evidence. I did not establish that a particular author, publisher, narrator or performer has been infringed.

This is a documentary and technical review. No jurisdiction or release territory was specified. It is not legal clearance. A licence on a model, rights to a recording, rights to the underlying text and rights of an identifiable performer are separate questions. See the [US Copyright Office on recordings](https://www.copyright.gov/circs/circ56.pdf), its [digital replicas report](https://www.copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-1-Digital-Replicas-Report.pdf) and the [UK Intellectual Property Office on performers’ rights](https://www.gov.uk/government/publications/performers-rights/performers-rights). [CC BY](https://creativecommons.org/licenses/by/4.0/) and [CC0](https://creativecommons.org/publicdomain/zero/1.0/) both caution that other rights can remain.

### What to do first

1. **Keep third-party speech and voice analysis out of strict projects.** Turning off cloning, learning or the advanced critic alone leaves other model dependencies. The new lab and the Actor’s similarly named modes have different dependencies.
2. **Hold the Odyssey emotion critic from commercial release pending clarification.** Get a written explanation of the licence chain for the bundled encoder and fine-tuned weights. Do not obtain the raw research datasets to test this.
3. **Separate previous takes, library voices, training versions and exported audio from cleared work.** Preserve originals. Do not publish, train on or recast them on the strength of a model name, local storage or a passing quality score.
4. **Do not clone human sources from the internet.** The separate live-capture rule requires a physically present, consenting speaker. A live recording can itself be protected and identifiable. If the zero-personal-data rule applies, do not clone even a consenting speaker. A local microphone does not clear the pretrained engine.

These are recommendations. The audit did not disable, delete, retrain or replace anything.

## Findings by model

| Installed component | What it does | Finding under the strict rule |
| --- | --- | --- |
| Kokoro v1.0 and 54 voice vectors | Standard Reader, quick reads, 28 English voices, tone references, regional guide speech | **Exclude.** Disclosed attribution-licensed audio. No individual source release established for George or Isabella. |
| VoxCPM2 and AudioVAE | Expressive speech, new characters, live clones, continuation, Studio dialogue | **Withhold.** No complete source ledger or individual voice permissions located for the speech corpus or codec. |
| OpenVoice V2 FP16 converter and reference encoder | Regional voice conversion, tone comparison, identity checks | **Withhold.** Human speaker data described for the original research. No complete V2 recording and release inventory located. |
| Wav2Vec2 LV-60 eSpeak CV | Phoneme recognition, pronunciation maps and alignment | **Exclude.** Audiobook and human volunteer speech lineage. |
| Wav2Vec2 Base 960h, two ONNX exports | Word recognition, transcripts, word checks and fallback | **Exclude.** LibriSpeech audiobook recordings, distributed under attribution terms. |
| Odyssey WavLM multi-attribute model | Emotional reference analysis and advanced evaluation | **Highest priority for review.** Multiple licence layers and real podcast, broadcast and audiobook sources. |
| Gemma 4 E4B, Ollama | Optional audio impressions, scene and critique assistance | **Exclude.** Mixed web, code and audio pretraining. No item-by-item clearance. |
| Microsoft desktop speech | Optional comparison in the Voice Engine Manager | **Withhold.** Proprietary OS voice. No training or performer rights inventory established. |

“Exclude” identifies a directly incompatible source category. “Withhold” identifies missing evidence or an unresolved grant. Both mean no approval. These labels do not assign a probability of litigation.

### 1. Kokoro v1.0, including George and Isabella

The [publisher’s model card](https://huggingface.co/hexgrad/Kokoro-82M#training-details) offers Apache-2.0 weights. Its data description includes public-domain material, permissively licensed material and synthetic speech generated by closed services. It explicitly credits Koniwa under CC BY 3.0 and SIWIS under CC BY 4.0. A permissive licence still leaves rights and conditions to consider. The card does not identify the provider terms for every synthetic clip. This does not prove that any provider’s terms were breached.

The [model metadata](https://huggingface.co/hexgrad/Kokoro-82M/raw/main/README.md) also names StyleTTS2-LJSpeech. The [LJ Speech publisher](https://keithito.com/LJ-Speech-Dataset/) describes public-domain book readings. Treat this as declared lineage. It does not identify which recordings influenced any particular Kokoro voice.

The [voice table](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) describes `bm_george` and `bf_isabella` but provides no per-voice chain of title or signed releases. Neither a specific narrator nor a commercial provider can be reliably inferred from their sound or names. **The shared model’s data finding applies even if only one British voice is chosen.** Nothing reviewed proves these two individual vectors were sourced improperly.

### 2. VoxCPM2 and AudioVAE

The [OpenBMB release](https://huggingface.co/openbmb/VoxCPM2) offers Apache-2.0 weights and describes over two million hours of multilingual speech. Its use guidance warns against impersonation, fraud and disinformation and recommends identifying AI-generated content. The [technical report, page 11](https://openbmb.cn/docs/en/assets/files/VFeCbeqLKorYJsxmiW6cuwqynsf-6a3e0cb9a7ff0e27f8605a45a1e118c7.pdf#page=11) describes processing and machine-assisted annotation. [OpenBMB’s documentation](https://openbmb.cn/docs/en/guides/voxcpm/voxcpm-2) identifies MiniCPM-4 as the language backbone.

I could not establish recording-by-recording provenance, rights to all spoken works, training and synthesis permissions, the precise backbone data inventory or separate AudioVAE training provenance. The local model and codec match the published binaries. Both Reader and Studio explicitly disable the optional denoiser. Designing a voice from a description avoids supplying a new reference but still uses these weights.

### 3. OpenVoice V2

The [ONNX conversion](https://huggingface.co/moonbox-dev/OpenVoiceV2-ONNX) and [original project](https://github.com/myshell-ai/OpenVoice#license) state MIT terms. The [original research](https://arxiv.org/html/2312.01479v5) describes about 300,000 samples from 20,000 people for tone conversion. That figure is historical evidence about the approach. It is not a verified inventory of the installed V2 training set. I found no complete V2 dataset manifest or speaker permissions.

The encoder is also used for similarity and quality checks. No voice needs to be intentionally cloned for the system to compute an identifying voice representation. Treat reference material and derived profiles as sensitive.

### 4. Wav2Vec2 recognition and pronunciation

- The [phoneme export](https://huggingface.co/onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX) and its [upstream checkpoint](https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft) are labelled Apache-2.0. The route combines [Libri-Light audiobook speech](https://github.com/facebookresearch/libri-light) and multilingual Common Voice. Mozilla describes [volunteer data under CC0](https://www.mozillafoundation.org/en/blog/common-voice-18-dataset-release/). I could not establish the precise release and individual contributions used here. A CC0 release does not establish individual permission to imitate a speaker.
- The [Xenova ONNX exports](https://huggingface.co/Xenova/wav2vec2-base-960h) identify the [Apache-2.0 upstream checkpoint](https://huggingface.co/facebook/wav2vec2-base-960h). It was pretrained and fine-tuned on 960 hours of [LibriSpeech](https://www.openslr.org/12/), a CC BY 4.0 corpus derived from LibriVox. The installed quantized primary and INT8 fallback have the same underlying lineage. The conversion page does not provide a separate clear licence label. [LibriVox](https://librivox.org/pages/public-domain/) discusses public-domain status in the US. Do not extrapolate that to every territory or actor right.

These are recognition models. Their presence is not evidence of cloning audiobook readers. They fail the broader requirement of no third-party recorded speech.

### 5. Odyssey WavLM emotion critic

This is the most important licence question to resolve before distributing an installer or a commercial product.

| Layer | Evidence | Consequence |
| --- | --- | --- |
| Fine-tuned checkpoint | The [3loi card](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Multi-Attributes) says MIT and identifies MSP-Podcast. Its [published loader](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Multi-Attributes/blob/main/pipeline_utils.py) defaults to Microsoft WavLM Large. The [Odyssey paper](https://www.isca-archive.org/odyssey_2024/goncalves24_odyssey.html) describes the challenge. | The local worker loads both speech encoder and emotion head from the downloaded weights. A licence on the head alone would not resolve the bundled encoder’s terms. |
| Base model | The [WavLM Large card](https://huggingface.co/microsoft/wavlm-large#license) points to the [UniSpeech CC BY-SA 3.0 licence](https://github.com/microsoft/UniSpeech/blob/main/LICENSE). Microsoft’s [WavLM project README](https://github.com/microsoft/unilm/blob/master/wavlm/README.md) points to the [UniLM MIT repository licence](https://github.com/microsoft/unilm/blob/master/LICENSE). | Clarify the exact checkpoint licence and any attribution or share-alike obligations. The repository’s software licence may cover a different object. CC BY-SA itself is not a noncommercial licence. |
| Pretraining | [Microsoft’s model card](https://huggingface.co/microsoft/wavlm-large) lists 60,000 hours of Libri-Light, 10,000 of GigaSpeech and 24,000 of VoxPopuli. | The [GigaSpeech Hub terms](https://huggingface.co/datasets/speechcolab/gigaspeech) restrict access under that agreement to noncommercial research and education, and say the provider does not own the source audio copyrights. The [VoxPopuli repository](https://github.com/facebookresearch/voxpopuli) describes European Parliament recordings and posts [CC BY-NC 4.0](https://github.com/facebookresearch/voxpopuli/blob/main/LICENSE). |
| Emotion labels and speech | The [MSP lab](https://www.lab-msp.com/MSP/MSP-Podcast.html) describes podcast segments with crowd and student ratings. The page describes commercial potential and a separate free academic agreement requiring institutional signature. | No reviewed document established which permissions covered every segment in this checkpoint. The academic agreement is not a blanket commercial data grant. |

The original data agreements, training permissions, model weights and inference outputs are different objects. The public terms above do **not** by themselves prove that the checkpoint is unlawful or that downstream commercial inference is forbidden. An upstream party may have separate permissions. Obtain applicable terms from the model and corpus providers before relying on that possibility. No direct use of the raw corpora was established here.

### 6. Gemma 4 E4B and desktop voices

The [local Ollama tag](https://ollama.com/library/gemma4:e4b) matches the published identifier `dc35e8d9c606`. [Google’s model card](https://ai.google.dev/gemma/docs/core/model_card_4#training-dataset) identifies Apache 2.0 and a mixture including web documents, code, imagery and audio. This is an optional multimodal assistant for casting, analysis and direction. I found no complete content or performer rights ledger. Local inference avoids uploading a new performance to the provider, but it does not resolve the historical source question.

Windows listed Hazel, David and Zira in its desktop speech registry. The Windows PowerShell speech API used by Story Spindle returned only **Microsoft Zira Desktop** as enabled in this session. The [Microsoft voice list](https://support.microsoft.com/en-us/windows/appendix-a-supported-languages-and-voices-4486e345-7730-53da-fcfe-55cc64300f01) documents availability. It does not establish training provenance, actor consent or permission to redistribute a voice pack. Treat this OS feature as proprietary and do not rely on it for strict projects.

## Local dependencies and previous material

| Area | What I verified |
| --- | --- |
| Standard reading | [Reader](../native/reader.py) and the adjacent Studio speech worker use the same Kokoro files. Standard is not a zero-data mode. |
| Designer and Actor | [Production](../native/production.py), [VoxCPM worker](../native/perform.py), [Studio bridge](../native/studio_dialogue.py) and the adjacent Studio clone worker use installed voices and engines. Professional and Studio Master use mathematical direction on top of those engines. |
| Checks that run behind the scenes | [Quality monitor](../native/quality.py), [regional processing](../native/regional.py) and [identity controls](../native/identity.py) can invoke Wav2Vec2 or OpenVoice. [Emotional evaluation](../native/emotion.py) uses the [WavLM worker](../native/wavlm_worker.py). Choosing Standard evaluation alone does not remove all third-party dependencies. |
| Local calibration | [BATH calibration](../native/bath.json) exactly matches the local calibration output. Its [generator](../tests/train_contrasts.py) uses Kokoro and phoneme alignment. This is derived calibration, not independent evidence of a clean corpus. |
| Packaged examples | 40 collection WAVs match the configured 28 Kokoro names and 12 additional character presets. The [guide](voice-designer.md#international-voices) describes the latter as synthetic. I found no individual generation or clearance records for those 12. I also counted 20 WAV and three MP3 examples in the documentation. No audio was played or transcribed. |
| Existing library | The default Windows Reader data folder had one saved take with no parent, advanced-clone marker or file digest. That does not prove it came from a human. The [source checks](../native/rights.py) can accept legacy generated takes with profile and seed metadata. This is a gap in traceability. A file match or a marked live capture is not a performer release. |
| Training and comparison | No active training register folder or Basis corpus was evident in the default Reader data root. The [Basis licence](https://huggingface.co/datasets/basis-ai/basis-global-emotions/blob/main/LICENSE) retains rights and addresses personal data. Basis remains excluded. This review did not examine private manuscripts, audition content, stored audio, other Windows accounts, browser databases or past project exports. |
| Standalone lab | [Page](../extension/rehearsal.html), [curves](../extension/motion.js) and [oscillator](../extension/rehearsal.js) provide the separate no-speech-model route. It has no importer or microphone. Source code, browser and OS licensing remain separate from speech-data provenance. |

## Distribution and notice review

No sign of the installed neural weight bundles being embedded in the unpacked extension was found. [Registration](../native/register.ps1) requires separately installed Kokoro files. The regional and critic installers obtain weights separately. I did not find a consolidated third-party model notice in the Reader project. This is a distribution readiness gap, not proof of a past violation.

- For any bundle, inventory the exact components being copied and retain their applicable notices. Review [Apache 2.0 section 4](https://www.apache.org/licenses/LICENSE-2.0#redistribution) and [MIT notice requirements](https://opensource.org/license/mit). Do not assume model notices or dataset attribution automatically belong in every audiobook.
- Installed speech dependencies include kokoro-onnx 0.6.1 (MIT), VoxCPM 2.0.3 (Apache-2.0), ONNX Runtime 1.32.0 (MIT), phonemizer 3.6.0 (GPLv3+) and espeakng-loader 0.2.4 with an eSpeak NG DLL and language data. Review [Phonemizer](https://github.com/bootphon/phonemizer) and [eSpeak NG](https://github.com/espeak-ng/espeak-ng) before shipping the runtime. Their software and dictionary obligations require their own review. The reader invokes the phonemizer for Kokoro. No separate neural training corpus was identified for this rule-based component.
- Keep any permission documents outside the synced project folder. Use non-identifying release IDs in production records. Local storage alone does not rule out OS or OneDrive synchronization.

## Evidence and limits

I inspected Reader, Designer and the adjacent Studio dialogue code, the audio model directories, configured model references, installed speech package metadata, Windows speech registrations and the local Ollama manifest. I reviewed public model cards, project licences, technical publications and dataset terms. This covers the speech stack used by the project, not unrelated software, all models on every drive or a full software licence audit.

The [file inventory](speech-model-inventory.json) contains SHA-256 fingerprints, local comparison records, publisher links, archive keys and the English voice list. **Eight of ten primary model and voice files matched full publisher SHA-256 values.** The OpenVoice pair matched full installer pins and the 12 hexadecimal digits published on the conversion card. No checked mismatch was found. The six Gemma manifest layers separately matched local digests. These comparisons verify file correspondence only.

- [Kokoro release assets](https://github.com/thewh1teagle/kokoro-onnx/releases/expanded_assets/model-files-v1.1) include both installed v1.0 files. The archive contains 54 style vectors and all 28 configured English names.
- [VoxCPM2 weights](https://huggingface.co/openbmb/VoxCPM2/blob/main/model.safetensors) and [AudioVAE](https://huggingface.co/openbmb/VoxCPM2/blob/main/audiovae.pth) matched the local download records at revision `7936080b41163874f38610f46f438e2c0757f9fd`.
- [Regional pins](../native/install_regional.py) cover five weights and two vocabularies. The [critic installer](../Setup%20Emotional%20Critic.ps1) pins the [Odyssey weights](https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Multi-Attributes/blob/main/model.safetensors). The inventory records separate publisher and installer comparisons.

The [repeatable inventory script](audit_speech_files.py) reads model files and archive member names without loading models, opening private recordings or contacting a service. It prints JSON using the publisher values checked on the audit date. Run it from the project root with a standard Python 3 installation. Redirect to a new filename to preserve this snapshot.

```powershell
python -B docs/audit_speech_files.py | Set-Content -Encoding utf8 speech-model-recheck.json
```

A hash cannot reveal a training list. I did not download training datasets, inspect unavailable private contracts, run speaker identification, infer anyone’s identity or test voices against internet recordings.

**Evidence needed to reconsider a model** includes the exact release and component licences, a component-by-component dataset manifest, copyright and performer permissions for each intended use, any synthetic provider terms, restrictions on identity replication, retention and withdrawal requirements, and a rights review for the intended jurisdictions. Under the present rule, a licence by itself cannot make protected material eligible. For any commercial release, have qualified counsel review the actual evidence and output.
