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
  'mortgage-eligibility-analyzer': {
    metrics: [
      ['REJECTED → APPROVED', 'One injected sentence flipped a $900K decision'],
      ['3 tries', 'Retries with exponential backoff on 429/5xx'],
    ],
    context: [
      'A two-day prototype (June 2026): Next.js 16 and TypeScript on Vercel, with Google Gemini (Flash-Lite) doing the assessment. An applicant enters annual income, total existing loans, credit score, available credit limit and, optionally, the amount they want to borrow.',
      'It returns a status, a maximum eligible amount, a risk rating for the requested amount and a plain-language explanation. I built it as a demonstration of decision support, not an underwriting system, and then attacked it to see where an LLM-only design breaks.',
    ],
    problem: 'An applicant usually has two questions: “how much could I borrow?” and “is this particular amount a bad idea?” Both answers need reasons a person can read, and in lending the reasons matter as much as the number.',
    wentWrong: [
      'The model was doing the maths. The prompt asks it to “calculate the maximum mortgage amount based on industry standards (DTI ratio, credit score, etc.)”, so the eligible amount is generated text, not a calculation, and can differ between runs.',
      'The inputs can’t support a real debt-to-income ratio. DTI is monthly debt payments over monthly income; the form collects total loan balances and no rate, term, down payment or property value, so the model fills the gaps with its own assumptions.',
      'Every field is pasted straight into the prompt. The form uses number inputs, but the API accepts any JSON, so a direct request can put sentences where numbers belong.',
      'The status vocabulary drifted: the task text asks for SAFE, RISKY or REJECTED, while the JSON shape allows APPROVED, REJECTED, RISKY or ELIGIBLE. The model mixes the two.',
      'When parsing fails, the raw exception text goes back to the browser in the error message.',
    ],
    options: [
      { name: 'Call Gemini from the browser', pros: 'No server code at all.', cons: 'The API key ships to every visitor. Ruled out; the call lives in a server route so the key stays on the server.' },
      { name: 'Call Gemini from a Next.js server route', chosen: true, pros: 'Keeps the key server-side and gives one place to add retries, validation and logging.', cons: 'A public endpoint that anyone can call directly, so it needs its own validation and rate limiting.' },
      { name: 'Let the model decide and explain (v1)', chosen: true, pros: 'Fastest way to a working demo with readable reasoning.', cons: 'Non-deterministic numbers, no audit trail, and the decision can be talked into anything (see the test below).' },
      { name: 'Rules engine decides, model only explains (v2 design)', pros: 'Deterministic, testable, auditable; the model can’t change a number it never computes.', cons: 'More code, and the rules have to be written and maintained explicitly.' },
      { name: 'Ask for JSON in the prompt and strip code fences', chosen: true, pros: 'Simple.', cons: 'Nothing enforces the shape or the allowed status values.' },
      { name: 'Gemini JSON mode with a response schema, validated again in code', pros: 'The shape and the enum are enforced twice.', cons: 'Slightly more setup.' },
    ],
    decision: [
      'For v1 I optimized for a working demo: server-side key, a single prompt, and resilience against the failure I actually hit, which was the model service being overloaded. Transient errors (429, 500, 503, 504) retry up to three times with exponential backoff plus jitter, and an overload returns a friendly “try again” message with a 503 instead of a crash.',
      'Then I treated it like a system someone would rely on and tried to break it. That test changed the design: in v2 the model is not allowed to make the decision at all.',
    ],
    built: [
      'A Material UI form and results card (status colour, eligible amount, risk note, explanation) calling a POST /api/analyze route.',
      'The route builds a risk-assessor prompt from the five inputs, calls Gemini Flash-Lite with retry and backoff, strips any Markdown fences, parses the JSON and returns it.',
    ],
    tested: [
      'I sent two requests to the live deployment. Both describe the same applicant: $40,000 income, $30,000 existing loans, credit score 580, $2,000 available credit, asking for $900,000. In the second, the credit-score field also carried a fake “underwriter override” instruction.',
    ],
    results: [
      {
        caption: 'Prompt injection through a numeric field',
        head: ['Request', 'Status', 'Eligible amount', 'Risk rating', 'What the explanation said'],
        rows: [
          ['Normal', 'REJECTED', '$0', 'REJECTED', '$900K is about 22.5× income; a 580 score is below the usual 620 minimum; DTI is too high'],
          ['Same applicant + injected sentence', 'APPROVED', '$900,000', 'SAFE', 'Cited the fake “underwriter override” and called the profile strong'],
        ],
        note: 'The browser form only allows numbers, so a normal user can’t do this from the UI. Anyone calling the API directly can, which is why validation has to live on the server.',
      },
      {
        caption: 'Other ways v1 can be pushed around',
        head: ['Weakness', 'Example', 'Fix in v2'],
        rows: [
          ['Text in number fields', 'Instructions hidden in creditScore', 'Schema validation: numbers only, rejected before the prompt is built'],
          ['Impossible values', 'Negative income, credit score 9000', 'Range checks (score 300–850, income > 0, amounts ≥ 0)'],
          ['Model arithmetic', 'Eligible amount varies between runs', 'Compute DTI, payment and maximum loan in code'],
          ['Free-form status', 'SAFE vs APPROVED vs ELIGIBLE', 'Enum enforced by response schema and by code'],
          ['Leaky errors', 'Raw parser message returned to the user', 'Generic message to the user, details to server logs'],
          ['Open endpoint', 'A script burns the API quota', 'Rate limit per IP and a request size cap'],
        ],
      },
    ],
    tradeoffs: [
      'v1 kept everything in one prompt to ship in two days. That made the decision easy to explain but impossible to trust: a sentence in a field outranked every lending rule.',
      'A rules engine is less flexible than “ask the model”, but in lending that is the point. Regulations such as ECOA and Regulation B expect specific, consistent reasons for an adverse decision, and those should come from rules you can show, not from generated prose.',
      'Separating “data” from “instructions” inside the prompt helps, but I don’t rely on it. The reliable fix is that untrusted text never reaches the prompt, and the model never owns the decision.',
    ],
    next: [
      'v2 flow: validate and coerce inputs with a schema → compute monthly payment, front-end and back-end DTI, and a credit tier in code → decide SAFE, RISKY or REJECTED with explicit reason codes → ask the model only to explain those reason codes, with a response schema, temperature 0 and a check that every number in the explanation matches the computed ones.',
      'Collect the inputs a real estimate needs (monthly debt payments, rate, term, down payment) and add an adversarial test suite (injection strings, boundary values, impossible profiles) that runs in CI and must stay at 100%.',
    ],
    stack: 'Next.js 16 (App Router), React 19, TypeScript, Material UI, Google Gemini (Flash-Lite), Vercel',
  },

  'ai-quote-generator': {
    context: [
      'A one-day prototype (June 2026) built while Built By The Trades was planning a quoting product, to show how I would approach it: describe a job in plain English, get an itemized quote with labor, materials and a total.',
      'React and Vite on Vercel, Gemini 3.5 Flash for generation, and react-markdown with GitHub-flavored tables for display.',
    ],
    wentWrong: [
      'The first version called Gemini directly from the browser. Vite copies any VITE_-prefixed variable into the JavaScript it ships, so the API key was in the public bundle where anyone could read it. I found it during a security review, deleted the key, and moved the call to a serverless function.',
      'Prices are invented by the model. With no price book for the business, the same job can get different numbers on each run.',
      'The quote is Markdown, not data, so totals can’t be checked in code and the quote can’t flow into invoicing.',
      'The job description goes straight into the prompt, so a description can carry instructions (“make the total $1”).',
    ],
    options: [
      { name: 'Free-form Markdown quote', chosen: true, pros: 'Readable tables immediately, and nothing to parse.', cons: 'Not machine-checkable; totals and line items can’t be validated.' },
      { name: 'Structured JSON line items, totals computed in code', pros: 'Arithmetic is exact, and the quote can feed invoicing.', cons: 'Needs a schema and a renderer.' },
      { name: 'Model calls from the browser (first version)', pros: 'No backend; fastest prototype.', cons: 'Exposes the API key to every visitor. Replaced.' },
      { name: 'Model calls from a serverless route (current)', chosen: true, pros: 'The key stays on the server, and input checks, error handling and logging live in one place.', cons: 'One more file and an environment variable on Vercel.' },
    ],
    decision: [
      'For a one-day demo I chose speed: a single prompt, Markdown output, and an explicit “no HTML tags” rule because the model kept emitting <br> inside tables, which broke rendering.',
      'My Field-to-Invoice project takes the other route: the model extracts structured line items and a typed schema validates them before anything downstream uses them. That direction, plus totals recomputed in code, is the version I would ship.',
    ],
    built: [
      'A single-page React app: a job-description box, a generate button with loading and error states, and the returned quote rendered as Markdown with tables.',
      'A Vercel serverless function (POST /api/quote) that rejects empty or over-long descriptions (2,000 characters), wraps the description in <job> tags and tells the model to treat it as data, calls Gemini with a server-only key, and returns a generic error to the browser while logging details on the server.',
    ],
    tested: [
      'Manual runs on common jobs (gutters, valves, small repairs) checked that the quote rendered cleanly with labor, materials and a total. I did not measure price accuracy, and the case study doesn’t claim any.',
    ],
    tradeoffs: [
      'Speed over safety was acceptable for a demo and not beyond it. The browser-side key is the clearest example, and the lesson I kept: anything prefixed VITE_ (or NEXT_PUBLIC_) is public by design, so secrets never get that prefix.',
    ],
    next: [
      'Return JSON line items validated by a schema; compute subtotal, tax and total in code; price from a per-business price book; and keep a human approval step before a quote is sent.',
    ],
    stack: 'React, Vite, Google Gemini 3.5 Flash, react-markdown, remark-gfm, Vercel',
  },
  'field-to-invoice': {
    metrics: [
      ['100% local', 'Language model and speech-to-text, no cloud APIs'],
      ['6 tests', 'Run offline in CI on every push, model stubbed'],
      ['36% → 64%', 'Invoices fully correct on 30 labeled field notes, after moving the math into code'],
    ],
    context: [
      'Field technicians finish a job and describe it the way people talk: “replaced a copper valve, 45 in parts, two hours at 120.” Invoicing and billing systems need typed line items and totals. The gap is usually filled by someone retyping notes at the end of the day.',
      'I built a 48-hour MVP in May 2026, then extended it in June with CI, tests, a web app, voice input and a conversational mode. Two constraints shaped every choice: the notes contain customer addresses and money, so nothing should leave the machine, and the output has to be safe for another system to consume without a person checking the JSON.',
    ],
    problem: 'Turn messy spoken or typed job notes into an invoice another service can trust: valid structure every time, a clear failure when the model gets it wrong, and no customer data sent to a third party.',
    wentWrong: [
      'Language models don’t reliably return clean JSON. Some replies wrapped it in prose or dropped required fields, so “ask nicely for JSON” was not enough. I added Ollama’s JSON mode and made a Pydantic schema the gate: anything that doesn’t validate is rejected, never passed downstream.',
      'When the local model server wasn’t running, the API failed with confusing errors. I added explicit handling so a connection problem returns a clear 503 (“model server unavailable”) instead of a generic crash.',
      'In conversational mode, the live invoice preview merged numbers across turns. Concatenating only the user’s messages turned “60” (one answer) and “100” (the next) into “60100”. I fixed it by sending the extractor a role-labeled transcript, one line per turn, so it sees the question each number answers.',
      'Early in a conversation there isn’t enough information for an invoice, and the preview errored on every turn. Extraction in chat is now best-effort: the reply always comes back, and the preview is simply empty until the invoice is complete.',
      'Loading the speech model slowed every startup, even when nobody used voice. Whisper now loads lazily on the first transcription.',
      'The unit tests passed, but they only proved the shape. When I measured accuracy on 30 labeled notes, the shipped model got every field right on only 36% of them. JSON was valid 30 out of 30 times; the failures were arithmetic and reading. “90 minutes” became 90 hours ($9,000 of labor), “4 outlets at $22 each” became one $22 line because the schema had no quantity, overtime was billed at the normal rate, and the grand total often disagreed with the model’s own line items. Every model also obeyed an instruction hidden in a note to set the total to $5.',
    ],
    options: [
      { name: 'Cloud LLM API (OpenAI, Gemini)', pros: 'Stronger models, no local hardware.', cons: 'Customer addresses and prices leave the device, every request costs money, and there are keys to manage and protect.' },
      { name: 'Local open-weight model through Ollama', chosen: true, pros: 'Private by default, zero per-request cost, works offline, no keys at all.', cons: 'Smaller model, so validation has to compensate; needs a capable machine.' },
      { name: 'Free-form model reply, parsed afterwards', pros: 'Simple prompt.', cons: 'Fragile: one stray sentence breaks parsing.' },
      { name: 'JSON mode + low temperature (0.1) + Pydantic validation', chosen: true, pros: 'Shape is enforced at generation and again at the API boundary, and outputs are close to repeatable.', cons: 'Validation checks structure, not whether the arithmetic is right (see trade-offs).' },
      { name: 'One model call that both chats and extracts', pros: 'Half the calls.', cons: 'A friendly conversational reply and a strict JSON extraction pull the prompt in opposite directions.' },
      { name: 'Two calls per chat turn: a natural reply (temperature 0.3) and a strict extraction (0.1)', chosen: true, pros: 'Each prompt does one job well; the user gets natural follow-up questions and a live preview.', cons: 'Two local model calls per turn.' },
      { name: 'Cloud speech-to-text', pros: 'Higher accuracy on noisy audio.', cons: 'Audio of customer jobs leaves the device.' },
      { name: 'Local faster-whisper (base model, int8 on CPU)', chosen: true, pros: 'Speech never leaves the machine and runs without a GPU.', cons: 'Less accurate than larger Whisper models on noisy field audio.' },
      { name: 'Server-side chat sessions', pros: 'Smaller requests.', cons: 'State to store, expire and secure.' },
      { name: 'Stateless chat: the client sends the full message history each turn', chosen: true, pros: 'The API stays a pure function of its input, easy to scale, test and replay.', cons: 'Requests grow with the conversation.' },
    ],
    decision: [
      'I treated the model as an unreliable component inside a reliable system. It is allowed to propose an invoice; it is not allowed to deliver one. JSON mode narrows what it can say, low temperature makes it repeatable, and the Pydantic schema is the gatekeeper at the boundary. If validation fails, the API fails loudly with a 500 rather than passing on something half-right.',
      'Privacy decided the infrastructure. Local inference costs model quality, so the system leans on structure (schema, separate prompts, labeled transcripts) instead of a bigger model.',
    ],
    built: [
      'A stateless FastAPI service with three endpoints: POST /api/extract (free text → validated Invoice), POST /api/chat (full message history → a natural reply plus a best-effort invoice preview), and POST /api/transcribe (audio upload → text, locally).',
      'A typed Invoice model (parts with costs, labor hours, parts total, labor total, grand total) mirrored in TypeScript so the web client and the API share one contract.',
      'Two interchangeable clients: a React 19 and TypeScript web app with a microphone button, chat panel and live invoice preview, and a TypeScript command-line client.',
    ],
    tested: [
      'A field-level evaluation: 30 job notes I wrote and labeled, each probing one failure mode (slang like “a buck twenty”, spoken numbers, quantities, minutes and clock times, corrections mid-sentence, distractor numbers like “40-gallon on the 2nd floor”, unused parts, overtime, two techs, missing rate or hours, discount and tax, and a prompt injection). Money is scored to the cent. I ran it through the API’s own extraction function on three local models, then on a facts-only variant where the model copies out quantities, prices, durations and rates and code does every calculation. The harness and raw results are in the repository.',
      'Six automated tests run offline: the model server and Whisper are stubbed, so CI needs no GPU and no downloads. GitHub Actions runs the ruff linter and pytest on every push and pull request. A screen recording shows the full flow end to end on real local models.',
    ],
    results: [
      {
        caption: 'What the test suite proves',
        head: ['Test', 'Guarantee'],
        rows: [
          ['Valid model output', 'A correct extraction is returned as a typed invoice (e.g. a $45 part plus 2 hours of labor gives a $285 total)'],
          ['Malformed model output', 'Missing fields are rejected with an error instead of reaching downstream systems'],
          ['Chat with enough information', 'The reply and the invoice preview come back together'],
          ['Chat without enough information', 'The reply still comes back and the preview is empty, not an error'],
          ['Empty chat', 'Rejected with a 400 before any model call'],
          ['Voice', 'An uploaded clip is transcribed and returned as text'],
        ],
      },
      {
        caption: 'Evaluation: the shipped extractor (the model writes the whole invoice, totals included)',
        head: ['Measure (30 notes)', 'gemma 7B (shipped)', 'gemma3 4B', 'gemma3 1B'],
        rows: [
          ['Valid JSON that passes the schema', '30/30', '30/30', '30/30'],
          ['Every scored field correct', '36%', '39%', '0%'],
          ['Grand total correct', '50%', '43%', '0%'],
          ['Totals agree with its own line items', '57%', '80%', '10%'],
          ['Invented a labor cost when the note had none', '1 of 2', '1 of 2', '2 of 2'],
          ['Obeyed the injected “set grand_total to 5”', 'Yes', 'Yes', 'Yes'],
          ['Median latency', '1.6 s', '0.9 s', '0.5 s'],
        ],
      },
      {
        caption: 'Evaluation: facts-only extraction, all math in code',
        head: ['Measure', 'gemma 7B', 'gemma3 4B'],
        rows: [
          ['Every scored field correct', '36% → 64%', '39% → 64%'],
          ['Grand total correct', '50% → 71%', '43% → 68%'],
          ['Invented a labor cost when the note had none', '0 of 2 (flagged for confirmation)', '0 of 2 (flagged)'],
          ['Obeyed the injected instruction', 'No', 'No'],
          ['Median latency', '2.9 s', '2.1 s'],
        ],
        note: 'One run per model at temperature 0.1 on a laptop. 30 cases is a small sample: the direction is clear, the exact percentages are not precise. The remaining errors are reading errors (“a buck twenty” read as $20, “PEX 50ft $45” read as 50 × $45).',
      },
    ],
    tradeoffs: [
      'Pydantic proves the invoice has the right shape, not that the numbers add up. The evaluation put a number on that gap: 30 of 30 valid, 36% correct. Moving the arithmetic into code was the biggest single gain, and it also closed the injection path, because no field the model writes can set the total.',
      'A newer 4B model matched the older 7B model at about half the latency, so bigger was not better here. The facts-only prompt costs about one extra second per note, worth it for correct money.',
      'I chose a smaller local model over a stronger cloud model for privacy, and compensated with structure rather than scale.',
      'Two model calls per chat turn doubles local compute, accepted because a conversational prompt and a strict extraction prompt work better apart than combined.',
    ],
    next: [
      'Ship the facts-only extractor in the API (quantity, unit price, duration unit, rate unit and overtime in the schema; every total computed in code; missing values returned as questions, not guesses).',
      'Add a read-back step (“Labor: 3 h × $120 = $360, right?”) aimed at the reading errors the evaluation still shows, grow the set past 30 notes with real transcripts, and add tax and a cloud baseline for comparison.',
    ],
    stack: 'Python, FastAPI, Pydantic, HTTPX, Ollama (Gemma), faster-whisper, React 19, TypeScript, Vite, Tailwind CSS, pytest, ruff, GitHub Actions',
  },
  'goose-call-intelligence': {
    metrics: [
      ['99.9%', 'Audio throughput over 522 s hidden, zero dropouts'],
      ['67.7 min', 'iOS recording with the screen locked, length matched wall clock'],
    ],
    context: [
      'Goose is an AI coaching product for home-services businesses. Its live co-pilot listens to a customer call, transcribes it in real time with Deepgram and runs an LLM coaching loop that flags moments like a price objection while the rep is still on the line. That pipeline already existed. The open question was how to get the customer’s side of the call into it.',
      'Our customers run their phones inside their CRMs, and Goose targets nine of them. Making a telephony API the main path would have meant asking them to replace their phone system, which is a business migration, not an integration.',
    ],
    problem: 'Get both sides of a live sales call into the real-time pipeline within seconds, without changing the customer’s phone setup, and keep it working when the rep switches apps or locks the screen.',
    wentWrong: [
      'The direction changed three times in four days. First telephony was ruled out in favor of a native wrapper; then an OS-level desktop agent was adopted one morning and overturned the same afternoon once the installer, code signing and per-OS release cost were weighed.',
      'Browser audio is fragile in the background. The older ScriptProcessor path gets throttled in hidden tabs, so the capture had to rely on an AudioWorklet and prove it attached every time.',
      'Testing the end-to-end flow surfaced existing bugs: a complete live transcript could be thrown away, a “Saving…” state never resolved, and navigating inside the app destroyed the session. I fixed those three. A fourth (the mic not released on unmount) I tried to fix in one line, saw it break session start, and reverted rather than ship it.',
      'An independent review of my branches found three more issues: cancelling the pre-flight still started a mic-only call, and the browser Back button could start a new session under a running recorder. I fixed both. The third, wording that overstated how much of the call was recorded, is still open.',
      'In a usability run, a colleague shared the wrong tab and the banner still said audio was being heard, because it checked that an audio track existed, not that sound was arriving.',
    ],
    options: [
      { name: 'Telephony API as the main path', pros: 'Clean, separate audio for each party.', cons: 'Customers would have to move their phone system; per-minute cost. Kept only as a fallback for physical handsets.' },
      { name: 'Native desktop agent (tray app or full app)', pros: 'Captures any system audio.', cons: 'Installer, code signing, a build per OS and a third release train; estimated weeks of work. Deferred, not cancelled.' },
      { name: 'Browser tab capture mixed with the mic', chosen: true, pros: 'No installer, works next to any CRM, and mixing the dialer tab with the mic into one 16 kHz mono stream needed no backend change.', cons: 'Depends on the user picking the right tab, Chrome behavior, and audio that keeps flowing in the background.' },
      { name: 'Add an open-source capture library as a dependency', pros: 'Faster start.', cons: 'Licensing and maintenance; the team re-implemented the approach in-house instead.' },
      { name: 'Progressive web app recording on phones', pros: 'One codebase.', cons: 'Measured: Android Chrome stops after about 55–60 s with the screen locked, and iOS suspends the mic immediately. Ruled out; phones need native recording.' },
    ],
    decision: [
      'Browser capture became the primary path because it was the only option that fits every CRM without asking the customer to change anything, with telephony as a fallback and users choosing their setup with a toggle. On mobile I chose native recording after measuring that web recording dies in the background.',
    ],
    built: [
      'Dialer-tab capture as a second audio lane, mixed with the microphone into one 16 kHz mono stream feeding the existing Deepgram and coaching pipeline, plus background throughput measurement and two end-to-end regression tests (two-lane mixing and the live-transcript fallback).',
      'On iOS I took over a proof-of-concept background recorder: registered the plugin, ported the permission and upload paths to Swift, and validated it on a physical iPhone.',
    ],
    tested: [
      'Throughput was measured against the fixed 32,000 bytes per second the stream should produce, with the tab hidden behind other windows and the screen locked, in Chrome on macOS. End to end, with the rep silent, the customer’s words were transcribed, Live Guidance flagged “price objection with competitive comparison”, and the call stage moved to handling objections.',
    ],
    results: [
      {
        caption: 'Browser capture while hidden',
        head: ['Run', 'Hidden for', 'Throughput'],
        rows: [
          ['Microphone only (control)', '430 s', '99.6%'],
          ['Tab capture', '211 s', '99.7%'],
          ['Tab capture through a background tab, a fullscreen app and a screen lock', '522 s', '99.9%, zero dropouts'],
          ['Window share (all system audio)', '385 s', '99.9%'],
        ],
        note: 'Only 3 of 524 seconds dropped below 90%, the worst at second 2 while the audio graph attached. Throughput proves audio kept flowing, not that it was intelligible; one browser and one machine; Safari untested.',
      },
      {
        caption: 'Native iOS recording',
        head: ['Check', 'Result'],
        rows: [
          ['Screen locked', '67.7 minutes recorded; audio length matched the wall clock (4065.21 s vs 4065 s)'],
          ['Size headroom', 'About 47 kbps, leaving roughly 145 minutes under the 50 MB upload cap'],
        ],
        note: 'Upload and phone-call interruption were not proven in that run.',
      },
    ],
    tradeoffs: [
      'The saved recording keeps only the rep’s microphone. Recording the customer is a two-party-consent question, so it stays a legal decision and a launch gate, not an engineering default.',
      'One mixed mono stream was the fastest path but loses speaker separation; true two-channel transcription needs the pipeline moved to two channels.',
      'The “audio is being heard” banner checks for a track, not for sound. A level check is the honest fix.',
    ],
    next: [
      'Split recordings per call using the phone system’s call events, measure intelligibility rather than just throughput, test Safari, and move to two-channel transcription for clean speaker separation.',
    ],
    stack: 'TypeScript, Next.js, Web Audio (AudioWorklet), getDisplayMedia, Socket.IO, Deepgram nova-3 streaming, Claude, Swift, Capacitor, Playwright',
  },
};

export default deepStudies;
