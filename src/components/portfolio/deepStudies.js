// Long-form case studies, written in the order a reviewer asks about them:
// context, what went wrong, options weighed, how I decided, what I built, how I tested it,
// trade-offs and reversals, and what I'd do next.

const deepStudies = {
  'hey-goose-voice': {
    metrics: [
      ['8/8 → 0/5', 'Replies cut off by road noise, before → after'],
      ['−0.75 s', 'Median wait from end of speech to first audio'],
    ],
    context: [
      'Goose is an AI coaching app for field technicians and sales reps, and most of them use it from a van. I built two of its voice features. Hey Goose lets a rep ask questions hands-free, and Practice lets a rep rehearse a customer conversation against an AI persona that talks back.',
      'Both had to work on iPhone and Android inside the app’s web view, with no paid speech SDK, and in a vehicle, where engine noise, Bluetooth and car audio are the normal case.',
    ],
    problem: 'A driver can’t look at the phone. The assistant had to wake on a phrase, be interruptible by voice, ignore road noise, and answer quickly, all without new native builds or a licence fee.',
    wentWrong: [
      'Apple’s speech recognizer inside the iOS web view disrupted the audio session around each turn, so the browser’s built-in recognizer was ruled out on iPhone.',
      'The off-the-shelf wake-word engines either needed a commercial key for a custom “Hey Goose” keyword (Picovoice) or a custom model I couldn’t train in time (openWakeWord).',
      'The first hands-free build closed the mic while Goose was talking. The only way to stop a long reply was to tap the screen, which meant looking at it while driving.',
      'A van field test showed road noise cutting the Practice persona off mid-sentence. The interrupt fired on the first 96 ms audio frame scoring 0.5 or more, and an earlier, stricter setting had been reverted by accident in an unrelated commit.',
      'The same test showed replies were slow to start: 3.07 to 3.47 s from the end of the rep’s speech to the first audio, because nothing was sent until the whole LLM reply was generated.',
    ],
    options: [
      { name: 'Wake word: browser speech recognition in a loop', pros: 'Free, about 1 s latency.', cons: 'Ruled out on iOS (above). On Android the system recognizer beeps on every restart and ends after a few seconds of silence, so a loop is a noisy, battery-hungry restart cycle.' },
      { name: 'Wake word: on-device recognizer (Vosk in WebAssembly)', pros: 'Free, and no audio leaves the phone.', cons: 'A full speech-to-text model running continuously drains the battery, and a grammar-limited recognizer gives more false triggers.' },
      { name: 'Wake word: native speech plugins', pros: 'Free and low latency.', cons: 'Needs new app-store builds on both platforms, which were blocked at the time.' },
      { name: 'Wake word: voice-activity gate plus a short cloud check', chosen: true, pros: 'A Silero voice detector listens locally, and only clips that sound like speech go to Deepgram nova-3 with “Hey Goose” boosted as a keyterm. One code path on iOS, Android and web; reuses the existing transcription route; no new dependency or store release.', cons: 'Needs signal, sends short clips to a speech API, and adds a small usage cost, capped at about $0.25 per listening hour (about $0.01 in a quiet cab).' },
      { name: 'Interrupting: stop on any speech while the AI talks', pros: 'Instant.', cons: 'Any noise, or the assistant’s own voice through the speaker, would cut replies off. Rejected.' },
      { name: 'Interrupting: interrupt only after the library’s minimum-speech check', pros: 'A one-line change.', cons: 'The library counts every speech frame in a segment, not consecutive ones, and steady rumble can hold one segment open for a whole reply, so scattered spikes still add up to a false interrupt.' },
      { name: 'Interrupting: my own gate on the frame scores while the AI is mid-reply', chosen: true, pros: 'Stops only when 5 of the last 6 frames score 0.8 or more (about 480 ms of real speech). Bursts, scattered spikes and steady rumble never add up. Pure function, unit tested.', cons: 'A genuine interruption lands about 0.4 s later than before.' },
      { name: 'Interrupting: lower the AI’s volume on the first frame, then stop or restore', pros: 'Feels instant.', cons: 'iOS ignores the audio element’s volume property, so it does nothing on iPhones.' },
      { name: 'Latency: keep buffering the reply and trim the smaller delays', pros: 'Keeps the simple, safe fallback.', cons: 'Each remaining delay (silence wait, batch transcription) is a smaller share and riskier to cut. A shorter silence wait cuts reps off mid-pause.' },
      { name: 'Latency: stream each sentence as soon as its audio is ready', chosen: true, pros: 'The biggest saving, and the fallback (retry, then a second model) still can’t speak a reply twice, because it only fires if nothing has been played yet.', cons: 'If the model fails after the rep has started hearing the reply, the reply ends at the last complete sentence instead of being regenerated. Those failures are rare, since overload errors come at the start.' },
    ],
    decision: [
      'Every choice had the same test: when it fails, does it fail in the safe direction? For the wake word, the phrase has to open the utterance and is keyterm-boosted, so a miss means Goose doesn’t wake and the rep taps. For interrupting, the gate asks for at least as much speech as the detector itself, so a cough can’t stop the persona and then get thrown away, which would leave the conversation with no turn. For streaming, the fallback is only allowed before the first sentence plays.',
      'For stopping replies by voice, I kept the mic open during replies with a filter that ignores anything matching the reply’s own words. Only “Hey Goose…” interrupts: “Hey Goose, stop” ends the reply, and “Hey Goose, <question>” replaces it. Tapping anywhere also always works, and a switch closes the mic during replies for full-quality audio if a car or headset misbehaves.',
    ],
    built: [
      'Hands-free listening: a local Silero voice gate, short-clip Deepgram checks with keyterm boosting, a budget of 12 checks a minute so long replies can’t starve the next wake-up, and a follow-up window of 8 seconds when Goose ends a reply with a question.',
      'One stop path for every exit: leaving the tab, locking the screen, a phone call taking the mic, or switching conversation. It cancels any check still in flight, releases the screen wake lock and shows the reason under the switch. The switch starts Off on every visit, so the mic only opens after a tap, which also unlocks audio playback on iOS.',
      'A barge-in gate over the detector’s frame scores, with a per-turn log of frames, peak score, frames over the line and whether it fired, so a device run shows how much noise or echo the mic actually hears. Mic auto-gain is off, because it amplified road noise.',
      'Sentence streaming from the reply route: sentences go out strictly in order, their speech is rendered three at a time, and a reply cut short is marked as truncated so the transcript holds exactly what was spoken.',
    ],
    tested: [
      'I tested on staging previews with Chrome’s fake microphone playing a fixed script, so before and after runs heard identical audio. Then I repeated the key checks on a real iPhone, on the speaker and on Bluetooth headphones.',
    ],
    results: [
      {
        caption: 'Barge-in under simulated road noise',
        head: ['Build', 'Replies cut off by rumble and blips', 'Real talk-overs that still interrupted'],
        rows: [['Before', '8 of 8', 'not measured'], ['After', '0 of 5', '4 of 4']],
        note: 'Simulated with a fake mic; an iPhone passed on the speaker and on Bluetooth. Android device runs are still owed.',
      },
      {
        caption: 'Latency, medians in seconds, side-by-side runs on staging',
        head: ['Run', 'Turns', 'Rep quiet → first audio', 'Reply wait', 'Transcription'],
        rows: [
          ['Before, run 1', '6', '3.22', '1.64', '0.84'],
          ['Before, run 2', '8', '3.35', '1.89', '0.81'],
          ['After, run 1', '6', '3.12', '1.20', '1.07'],
          ['After, run 2', '8', '2.60', '1.01', '0.84'],
        ],
        note: 'The side-by-side pair (same minutes, same provider conditions) is the fair comparison: 0.75 s faster. The reply wait also became steadier (0.88–1.32 s after, versus up to 3.3 s before).',
      },
    ],
    tradeoffs: [
      'I accepted a real interruption landing about 0.4 s later in exchange for the persona no longer being cut off by noise.',
      'Hesitant, fluttering speech that never reaches 5 of 6 frames is not treated as an interruption. A reviewer suggested counting any finished speech segment; I didn’t, because long road rumble with scattered loud frames finishes as exactly that kind of segment and would bring the bug back.',
      'I reversed my own first design: the mic originally closed during replies. Field use showed drivers needed to stop Goose by voice, so it now stays open with an echo filter, with an Off switch as the escape hatch.',
      'The hands-free switch is not remembered between visits. It costs one tap, but the mic never opens without a gesture, and the first spoken reply doesn’t fail on iOS.',
    ],
    next: [
      'Streaming speech-to-text. After this work, the fixed costs are the 0.77 s silence wait and about 0.8 s of batch transcription, so that is now the largest lever.',
      'Android device runs, a per-audio-route matrix (speaker, wired, Bluetooth earbuds, car Bluetooth), and the battery run, with a bar of at most 5 extra percentage points per hour over a screen-on baseline.',
    ],
    stack: 'TypeScript, Next.js, Silero VAD, Deepgram nova-3, ElevenLabs, Claude with Gemini fallback, Screen Wake Lock API, Capacitor (iOS and Android)',
  },

  'toolbox-faq': {
    context: [
      'Toolbox is the help and support layer across eight products for trades businesses (CRM, coaching, dashboards and more). Owners, managers and technicians use the same products but are allowed to see different things, and support questions arrive in plain language.',
    ],
    options: [
      { name: 'Answer from the application code when the guides don’t cover it', pros: 'The broadest coverage.', cons: 'Code reaches the model at question time, so one crafted question could surface internals, and answers would be guesses.' },
      { name: 'One shared FAQ for everyone', pros: 'Simple.', cons: 'Technicians would see owner and billing answers, and managers would see owner-only steps.' },
      { name: 'Per-product, per-role guides, with answers written only from the matched guides', chosen: true, pros: 'Answers can only contain what the viewer is allowed to do, and every answer cites its source.', cons: 'Coverage is limited to what the guides say, so a miss has to fall through to a person.' },
      { name: 'Ranking the fallback examples: plain weighted keyword match', pros: 'Already existed for the guides.', cons: 'Common words such as “team” or “job” matched hundreds of stories.' },
      { name: 'Ranking the fallback examples: a vector index', pros: 'Better recall on paraphrases.', cons: 'Production had no embedding service or key, and another ticket owned that work.' },
      { name: 'Ranking the fallback examples: weighted keywords × word rarity (IDF), at most 3 per feature area', chosen: true, pros: 'Rare, specific words dominate; works with what production already had; deterministic and easy to test.', cons: 'No semantic matching, so paraphrases with no shared rare words can still miss.' },
    ],
    decision: [
      'I kept the guide-first path for strong matches and added a fallback that retrieves a small set of product user stories when the guides are weak, filtering by the viewer’s product access and role before ranking. Role separation lives in retrieval, not in the prompt, so the model never sees what the viewer couldn’t.',
      'For cost, the role-stable guide pool (about 26k tokens) sits in the prompt cache, and per-question context (about 2.4k tokens) is appended uncached. Answers use JSON-schema structured output, and when nothing relates the model abstains and routes the user to a person, logging the miss for the support dashboard.',
    ],
    results: [
      {
        caption: 'Tuning the fallback on 60 labeled questions',
        head: ['Setting', 'Tried', 'Result'],
        rows: [
          ['“Strong guide match” threshold', '9 vs 18', '18: right source for 55/60 questions; at 9, unrelated guides cleared the bar on common words and held examples back (47/60)'],
          ['Examples sent to the writer', '8, 10, 12', 'Same hits; kept 10 (the brief asked for 10–20; the code clamps to 20)'],
          ['Minimum example score', 'varied around 7', 'No difference'],
          ['Overall', 'before vs after', 'Correct source 41/60 → 55/60; for the 14 questions the guides missed, 11 recovered (0 before)'],
        ],
        note: 'The thresholds were tuned on the same 60 questions they are measured on, so treat this as an internal benchmark until it is re-checked on real misses.',
      },
    ],
    tradeoffs: [
      'I chose keyword-and-rarity ranking over embeddings knowing it would miss some paraphrases, because it shipped with what production had and is easy to reason about.',
      'Metric questions in Foreman are answered from the numbers the dashboards already calculate, never written by the model, so a confident wrong number can’t appear.',
    ],
  },

  'threat-identifier': {
    metrics: [
      ['0.79', 'F1 on the held-out dev set'],
      ['0.83 / 0.75', 'Precision / recall'],
    ],
    context: [
      'A solo project for CS 632Q, Introduction to NLP, at Pace University (fall 2024). My proposal aimed wide: spot fraud, cyberbullying and other harmful activity in online messages. For the model I narrowed it to toxic and threatening comments, because that is where a large, labeled, public dataset exists (Jigsaw, 159,571 comments).',
    ],
    problem: 'Moderation has to tell genuinely threatening or abusive text from ordinary text that uses similar words, and it has to be measured honestly on a dataset where only about one comment in ten is toxic.',
    wentWrong: [
      'Most of the categories in my proposal had no labeled data. Generating synthetic examples would have meant grading the model on text I wrote myself, so I narrowed the scope to Jigsaw’s toxic label.',
      'Jigsaw’s test file has no labels, so my first evaluation setup produced timing numbers and no metrics at all. I switched to a stratified 80/20 split of the labeled training data.',
      'Full-dataset runs were slow to iterate on, so I deduplicated the data and moved to a stratified 3,000-comment sample (2,400 train, 600 dev). A five-epoch run then took about 21 minutes on a Colab GPU.',
      'Validation loss bottomed out at epoch 2 and rose after it, while training loss kept falling to 0.008. The model was starting to memorize.',
    ],
    options: [
      { name: 'Classical pipeline from my proposal (TF-IDF or word embeddings, named entities, topic models)', pros: 'Cheap and interpretable.', cons: 'Many separate parts to tune, and weak on context: the same words can be a threat or harmless depending on the sentence.' },
      { name: 'Fine-tune a pretrained transformer (bert-base-uncased) for sequence classification', chosen: true, pros: 'Reads words in context, and the Hugging Face tooling gives a complete train, evaluate and save loop.', cons: 'Needs a GPU, and the 512-token limit truncates long comments.' },
      { name: 'Judge it by accuracy', pros: 'One familiar number.', cons: 'With about 10% toxic comments, a model that always says “not toxic” already scores around 90%.' },
      { name: 'Judge it by precision, recall and F1 on the toxic class', chosen: true, pros: 'Precision says how many alarms are real; recall says how many real cases were caught; F1 balances them.', cons: 'Less intuitive to non-specialists, so I added worked examples.' },
      { name: 'Keep the last or highest-F1 epoch (F1 0.81)', pros: 'The best number on this dev set.', cons: 'Validation loss was rising by then, a sign of overfitting that a 600-comment dev set can hide.' },
      { name: 'Keep the epoch with the lowest validation loss (epoch 2)', chosen: true, pros: 'The checkpoint most likely to generalize.', cons: 'Gives up about 0.02 of F1 on this dev set.' },
    ],
    decision: [
      'I chose the transformer because context is the whole problem here, and I chose the metrics before training so the result couldn’t be dressed up afterwards. When the epoch table showed overfitting, I kept the lower-loss checkpoint over the slightly higher F1.',
    ],
    built: [
      'A Colab notebook that deduplicates the data, draws a stratified sample, tokenizes with the BERT tokenizer, and fine-tunes with Hugging Face Trainer (5 epochs, batch size 8, 250 warm-up steps), selecting the best checkpoint by validation loss and logging every run to Weights & Biases.',
      'A Streamlit app that loads the model once and returns toxic and non-toxic probabilities for any comment, packaged in a Docker image with a health check and published as a live demo on Hugging Face Spaces.',
    ],
    tested: [
      'Every number below comes from the logged training run, on 600 held-out comments the model never trained on.',
    ],
    results: [
      {
        caption: 'Per-epoch results on the dev set',
        head: ['Epoch', 'Train loss', 'Val loss', 'Accuracy', 'Precision', 'Recall', 'F1'],
        rows: [
          ['1', '–', '0.407', '0.958', '0.854', '0.695', '0.766'],
          ['2 (kept)', '0.056', '0.164', '0.960', '0.830', '0.746', '0.786'],
          ['3', '0.056', '0.207', '0.965', '0.865', '0.763', '0.811'],
          ['4', '0.054', '0.272', '0.957', '0.754', '0.831', '0.790'],
          ['5', '0.008', '0.235', '0.963', '0.825', '0.797', '0.810'],
        ],
        note: 'Red-team checks on the live app found two failure modes: polite, passive-aggressive insults with no toxic vocabulary are missed, and aggressive compliments (“you killed that presentation”) are flagged, because violent verbs weigh heavily in the training data.',
      },
    ],
    tradeoffs: [
      'Training on a 3,000-comment sample made iteration fast but leaves accuracy on the table; the full dataset is the obvious next run.',
      'The label is binary (toxic or not), so threats, insults and hate speech are not told apart yet.',
    ],
    next: [
      'Train on the full deduplicated dataset with class weighting, evaluate on Jigsaw’s separately released test labels, and tune the decision threshold for the precision and recall a moderation team actually wants.',
      'Move to multi-label output (threat, insult, identity hate) and add a fixed set of context-dependent examples as a regression suite for the two failure modes above.',
    ],
    stack: 'Python, PyTorch, Hugging Face Transformers and Trainer, scikit-learn, Weights & Biases, Streamlit, Docker, Hugging Face Spaces',
  },
};

export default deepStudies;
