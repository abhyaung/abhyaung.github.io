// Long-form case studies for the remaining projects. Every fact here comes from the project's
// repository (code, commits, docs, tests) or my own project notes. Weaknesses I found when I
// re-reviewed each project in December 2026 are listed openly, with what I would change.

const deepStudiesMore = {
  'local-rag-engine': {
    context: [
      'A privacy-first question-answering system that runs entirely on my own machine. I pointed it at my own résumé, so the interface became a “résumé analyzer”: ask a question about a candidate and get an answer grounded only in that document.',
      'First release December 2025; in March 2026 I added PDF upload so a new document can be indexed from the UI.',
    ],
    problem: 'Answer questions about a private document without sending it to a hosted model, and keep answers tied to the right context (for example, a bullet point must stay attached to the company it belongs to).',
    wentWrong: [
      'Fixed-size chunks split bullet points away from the company names above them, so answers attributed work to the wrong employer. I switched to a sliding window of 150 words with a 30-word overlap, written down in the ingest code as the reason for the overlap.',
      'Querying before the first ingest crashed with “collection not found”. The service now gets or creates the collection at startup.',
      'Re-reviewing it in December 2026, I found the request queue I had planned for batching was never wired in: requests go straight to the model. I corrected the description everywhere rather than keep claiming batching.',
    ],
    options: [
      { name: 'Hosted LLM API', pros: 'Better answers, no local hardware.', cons: 'The document leaves the machine.' },
      { name: 'Local model through Ollama (Llama 3.2) with local embeddings', chosen: true, pros: 'Nothing leaves the device; no cost per question.', cons: 'Smaller model and slower answers on a laptop.' },
      { name: 'Keyword search over the document', pros: 'Simple and exact.', cons: 'Misses paraphrased questions.' },
      { name: 'Vector search (all-MiniLM-L6-v2 embeddings in ChromaDB, top 3 chunks)', chosen: true, pros: 'Finds relevant passages even when the wording differs.', cons: 'Chunking choices decide quality, which is exactly what broke first.' },
    ],
    decision: [
      'Privacy was the requirement, so everything runs locally: sentence-transformer embeddings, a persistent ChromaDB store, and Llama 3.2 through Ollama behind a FastAPI service, with a Streamlit client.',
    ],
    built: [
      'An ingest script that extracts PDF text, chunks it with overlap and rebuilds the vector collection; a FastAPI service with /generate (retrieve top 3 chunks, then answer) and /upload (save a PDF and re-index); and a Streamlit chat front end.',
    ],
    tested: [
      'Manual question-and-answer runs against my own résumé, shown in the repository screenshots. There is no automated test suite or retrieval benchmark yet, and I don’t claim accuracy numbers.',
    ],
    tradeoffs: [
      'Rebuilding the whole collection on every upload is simple but wipes the previous index; fine for one document, wrong for many.',
      'Uploads are not checked for type or size, and document text reaches the prompt as-is, so a document could carry instructions. Both need fixing before anyone else uses it.',
    ],
    next: [
      'Build a small labeled question set and measure retrieval hit rate and answer faithfulness across chunk sizes; validate uploads; and either implement real request batching or keep the design honestly single-request.',
    ],
    stack: 'Python, FastAPI, ChromaDB, sentence-transformers (all-MiniLM-L6-v2), Ollama (Llama 3.2), pypdf, Streamlit',
  },

  'dunkin-dashboard': {
    context: [
      'A dashboard for an owner of three Dunkin’ stores who needs each store’s costs, margins and item performance side by side. Built in June 2026 with realistic sample data (no real store figures are published).',
    ],
    problem: 'Give an owner one place to compare stores without three spreadsheets that each calculate profit slightly differently.',
    wentWrong: [
      'Store exports use inconsistent column names, so a strict CSV importer would reject real files. I added header matching that ignores case and punctuation and accepts known aliases.',
      'Uploading one file type (say, payroll) must not wipe the others. Each import type now merges into the store’s data without touching the rest.',
    ],
    options: [
      { name: 'Store totals as entered', pros: 'Simple.', cons: 'Totals drift from the item rows they should come from.' },
      { name: 'Derive every KPI from per-item and per-period rows', chosen: true, pros: 'One calculation path, so turnover, cost of goods and profit always agree across views.', cons: 'More computation in the browser.' },
      { name: 'Backend with a database', pros: 'Multi-user, durable.', cons: 'Hosting and auth for a single owner’s tool.' },
      { name: 'Fully client-side, saved in the browser', chosen: true, pros: 'No server, free to host on GitHub Pages, data stays on the owner’s device.', cons: 'Data lives in one browser; clearing it loses imports.' },
    ],
    decision: [
      'Derived figures over stored ones, because a dashboard that disagrees with itself loses trust immediately. And client-side, because one owner’s data does not justify a backend.',
    ],
    built: [
      'Per-store tabs with KPIs, a cost breakdown, a six-month turnover trend, item revenue and profit, and trending and underperforming items (Recharts). A CSV importer for inventory, weekly earnings and payroll, and local persistence with a reset to sample data.',
    ],
    tested: [
      'Checked by hand against the sample data. My re-review found one real issue to fix: turnover and payroll sum every uploaded week while cost of goods comes from item units, so margins can compare different time windows if uploads cover different periods.',
    ],
    tradeoffs: [
      'Fuzzy store matching makes imports forgiving but can attribute a row to the wrong store; an explicit store column would be safer.',
    ],
    next: [
      'Align every KPI to one selected date range, add tests with a small fixture whose margins are calculated by hand, and document the import format in the README.',
    ],
    stack: 'React 18, Vite, Recharts, PapaParse, localStorage, GitHub Pages',
  },

  rideease: {
    context: [
      'A final project (spring 2025) for a carpooling platform, originally named Hop-In. The repository includes the full project record: business case, requirements traceability matrix, UML (use case, activity, class, sequence), ER and data-flow diagrams, three sprint burndowns, acceptance tests and a demo video.',
    ],
    problem: 'Connect commuters going the same way: drivers post rides with seats, riders find rides that start and end near them, book a seat and pay.',
    options: [
      { name: 'Compute distances to every ride in application code', pros: 'Simple to write.', cons: 'Loads every ride for every search.' },
      { name: 'Geo queries in MongoDB ($geoWithin on 2dsphere indexes for start and end points)', chosen: true, pros: 'The database filters rides near both ends of the trip, with a configurable radius.', cons: 'Couples matching to MongoDB’s geo features.' },
      { name: 'Flat fare', pros: 'Simple.', cons: 'Unfair for long trips.' },
      { name: 'Distance-based fare: $2 for the first mile plus $1 per additional mile, using the haversine formula', chosen: true, pros: 'Predictable and easy to explain to riders.', cons: 'Straight-line distance, not road distance.' },
    ],
    decision: [
      'Geo-indexed matching in the database and Stripe PaymentIntents for card payments, with real-time ride updates over Socket.IO.',
    ],
    built: [
      'An Express and MongoDB backend with sign-up, login and password reset, ride creation, search, booking, reviews, ride status and history, and a Stripe payment-intent endpoint; and a React front end with Google Maps routes and Stripe Elements checkout.',
    ],
    tested: [
      'The project’s acceptance tests and demo video are in the repository. The code itself has no working automated tests.',
    ],
    tradeoffs: [
      'Reviewing it as a security exercise in December 2026, I found what I would fix first: a Stripe test secret key committed in the backend, the payment amount trusted from the client, a JWT middleware that exists but is never applied (the user id comes from the request body), and seat booking done as a non-atomic read-then-write that two riders could race for the last seat.',
    ],
    next: [
      'Move keys to environment variables and rotate them, compute the price on the server, apply authentication to every ride route, and book seats with an atomic conditional update.',
    ],
    stack: 'Node.js, Express, MongoDB (Mongoose, 2dsphere), Socket.IO, Stripe, JWT, React, Google Maps',
  },

  moveeasy: {
    context: [
      'A pay-as-you-go moving and delivery platform: customers book a vehicle, delivery partners take jobs, admins manage pricing. First built in May 2025 on Express and MongoDB; in June 2026 I migrated it to a serverless AWS backend.',
    ],
    problem: 'Run the platform without paying for an always-on server or database, and without rewriting eleven route groups of business logic.',
    wentWrong: [
      'The front end had 38 hard-coded localhost addresses across 20 pages, so it could not point at a deployed API. I replaced them with one configurable base URL.',
      'Distance pricing depended on Google’s Distance Matrix, which needs a billing account. I switched to OpenStreetMap: Nominatim for geocoding and OSRM for driving distance.',
    ],
    options: [
      { name: 'Keep MongoDB on a hosted server', pros: 'No code changes.', cons: 'A database to pay for and run around the clock.' },
      { name: 'DynamoDB behind a Mongoose-compatible adapter', chosen: true, pros: 'Pay per request; the controllers keep working with minimal changes; string ids keep API responses the same shape for the front end.', cons: 'Some queries become full-table scans.' },
      { name: 'Rewrite the backend as separate Lambda functions', pros: 'Idiomatic serverless.', cons: 'Rewrites every controller.' },
      { name: 'Run the existing Express app on Lambda behind API Gateway', chosen: true, pros: 'One app serves local development and Lambda.', cons: 'Cold starts on a larger bundle.' },
      { name: 'Google Distance Matrix', pros: 'Accurate, well supported.', cons: 'Requires an API key and billing.' },
      { name: 'OpenStreetMap (Nominatim + OSRM)', chosen: true, pros: 'No key and no billing.', cons: 'Community servers are rate-limited.' },
    ],
    decision: [
      'Migrate the storage and hosting, not the business logic. An adapter that mimics the Mongoose calls let me move to DynamoDB in one pull request; an atomic counter replaced the old auto-increment; tables are created at deploy time so Lambda never creates them on a cold start; and the Lambda uses an IAM role rather than static keys.',
    ],
    built: [
      'A React front end on GitHub Pages (with a 404 fallback so deep links work) and an Express API on Lambda and API Gateway backed by DynamoDB, covering customers, bookings, delivery partners, vehicles, pricing, payments, feedback, notifications and support.',
    ],
    tested: [
      'The migration was verified end to end against the live DynamoDB tables. There is no automated test suite.',
    ],
    tradeoffs: [
      'My December 2026 review found what I would fix before real users: passwords stored and compared in plain text, no authentication on the API routes, and login responses that include the stored record. Those are the first changes on the list.',
      'The README still describes the original MongoDB version and per-gram pricing that the code does not implement.',
    ],
    next: [
      'Hash passwords, add authentication and authorization to every route, replace scans with key-based queries, and update the README to match the serverless architecture.',
    ],
    stack: 'React, Express, AWS Lambda, API Gateway, DynamoDB (AWS SDK v3), OpenStreetMap Nominatim and OSRM, GitHub Pages',
  },

  'onair-control-panel': {
    metrics: [
      ['~800 → ~147 ms', 'Browser tab probing per refresh'],
      ['6.25% → 1%', 'Display brightness step size'],
    ],
    context: [
      'A personal tool I built in August 2026. In video calls I kept losing track of whether my mic and camera were live, so I turned a spare iPad next to my Mac into a physical “am I live?” panel with mic, camera, volume and display controls.',
    ],
    problem: 'Show the true mic and camera state of whatever meeting app is running, let me toggle it from another device, and never become a security hole on the home network.',
    wentWrong: [
      'Probing the browser for meeting state on every request was slow, because each AppleScript call costs 50–200 ms. A background poller now keeps state current and requests read it instantly.',
      'The panel flickered: a poll could overwrite a toggle that was still in flight. A sequence number, a boot id and conditional updates fixed three separate causes.',
      'Matching meeting buttons by label confused “Unmute mic” with “mute mic” in Teams. Word-boundary matching fixed it.',
      'System Events sometimes hangs instead of erroring, which froze the agent. Every subprocess now has a timeout.',
      'Pairing on the iPad was unreliable until the token was passed in the URL and kept in a cookie.',
    ],
    options: [
      { name: 'Native iPad app', pros: 'Best integration.', cons: 'Xcode, App Store or free provisioning that expires every 7 days.' },
      { name: 'Installable web app (PWA) served by the Mac', chosen: true, pros: 'No App Store; the same panel works for every agent.', cons: 'Plain HTTP on the local network.' },
      { name: 'Panel sends commands to run', pros: 'Flexible.', cons: 'A remote shell on my Mac.' },
      { name: 'Panel sends only action IDs from a fixed registry', chosen: true, pros: 'The core security rule: the client can trigger known actions, never arbitrary commands. Token compared in constant time, stored with owner-only permissions, server bound to the LAN interface.', cons: 'Every new control needs agent code.' },
      { name: 'Ship a prebuilt Mac app', pros: 'Easy install.', cons: 'An unsigned app can’t hold Accessibility permission for its helpers.' },
      { name: 'Install builds from source', chosen: true, pros: 'Permissions work reliably.', cons: 'A longer install.' },
    ],
    decision: [
      'Security first, then responsiveness: the action-ID registry is the rule everything else follows, and a poller with sequence numbers makes the panel feel instant without lying about state.',
    ],
    built: [
      'A shared PWA panel, a written protocol (state, layout and action endpoints), a macOS agent in standard-library Python with adapters for audio, browser meetings, camera, displays and system controls, a Swift menu-bar app, and a Windows agent in C#.',
    ],
    tested: [
      'Verified by hand on live calls, plus a doctor script that checks macOS permissions. The Windows agent is written but has not been compiled or run, and the README says so.',
    ],
    results: [
      {
        caption: 'Measured on my Mac',
        head: ['Change', 'Before', 'After'],
        rows: [
          ['Browser tab probing', '~800 ms per second of polling', 'One ~147 ms enumeration'],
          ['Display brightness read', '~500 ms (ioreg)', '~5 ms (cached preferences)'],
          ['Brightness step', '6.25%', '1.000%; 60 presses in 1.05 s, jumps land within 0.25%'],
          ['Typical toggle round trip', '–', '~220 ms (4 s deadline)'],
        ],
      },
    ],
    tradeoffs: [
      'The token travels over plain HTTP on the home network and lives in a long-lived cookie; acceptable on a trusted LAN, not beyond it.',
      'Meeting controls rely on each app’s page labels, which can change without notice.',
    ],
    next: [
      'Run and fix the Windows agent, add HTTPS for pairing, and add a browser extension so meeting state comes from the page directly.',
    ],
    stack: 'Python (standard library), Swift, Objective-C, JavaScript PWA, C# (.NET 8), AppleScript',
  },

  'financial-transaction-project': {
    context: [
      'A May 2026 prototype of asynchronous payment settlement: an API accepts a settlement request, Kafka carries it, and a consumer moves money between accounts in MongoDB. Docker Compose brings up the whole system, including a Mongo replica set and Kafka in KRaft mode.',
    ],
    problem: 'Accept settlement requests quickly without double-charging when a client retries, and handle messages that fail without losing them.',
    options: [
      { name: 'Settle synchronously inside the HTTP request', pros: 'Simple; the caller sees the final result.', cons: 'Slow requests, and a crash mid-transfer leaves the caller guessing.' },
      { name: 'Accept with 202 and settle asynchronously through Kafka', chosen: true, pros: 'Fast acknowledgment, retries and a dead-letter topic for failures.', cons: 'The caller must check the outcome separately.' },
      { name: 'Trust clients not to retry', pros: 'Nothing to build.', cons: 'Retries double-charge.' },
      { name: 'Idempotency key checked before publishing', chosen: true, pros: 'A repeated request with the same key is rejected.', cons: 'Has to be enforced on the consumer side too.' },
    ],
    decision: [
      'An event-driven design: validated requests (non-blank accounts, amount of at least 0.01) are acknowledged with 202, keyed by idempotency key, and consumed with three retries one second apart before going to a dead-letter topic. A deliberate “poison pill” amount simulates a failing message so the retry and dead-letter path can be tested.',
    ],
    built: [
      'A Spring Boot 4 API and Kafka consumer, MongoDB collections for accounts and idempotency keys, seeded test accounts, and a Compose stack with Kafdrop for inspecting topics.',
    ],
    tested: [
      'Integration tests run against real Kafka and MongoDB through Testcontainers: a successful settlement moves the balances, insufficient funds leaves them unchanged, and the poison-pill message leaves them unchanged.',
    ],
    tradeoffs: [
      'Re-reviewing it, I found the gaps a real system would need closed: the consumer doesn’t check the idempotency key on redelivery, the account version field isn’t enforced as optimistic locking, the two balance writes aren’t in a Mongo transaction, and a second listener in the same consumer group can take messages away from the real one.',
    ],
    next: [
      'Enforce idempotency in the consumer, add optimistic locking and a Mongo transaction around the two writes, remove the stray listener and the test-only poison pill from production code, and test a broker restart mid-settlement.',
    ],
    stack: 'Java 21, Spring Boot 4, Spring Kafka, MongoDB, Testcontainers, Awaitility, Docker Compose, Kafdrop',
  },

  'core-banking-api': {
    context: [
      'A banking REST API built in one evening in December 2025 with Spring Boot 3.4 and PostgreSQL: create accounts, deposit, withdraw, transfer and list transactions.',
    ],
    problem: 'Model accounts and money movement with correct balances and an audit trail.',
    wentWrong: [
      'Saving entities failed until id generation was switched to database identity columns, recorded in the commit history.',
    ],
    options: [
      { name: 'double for money', pros: 'Convenient.', cons: 'Rounding errors.' },
      { name: 'BigDecimal for balances', chosen: true, pros: 'Exact decimal arithmetic.', cons: 'More verbose.' },
    ],
    decision: [
      'New accounts always start at zero, withdrawals and transfers check for sufficient funds, and deposits and withdrawals write an audit transaction row.',
    ],
    built: [
      'Account and transaction entities, and endpoints for create, read, list, deposit, withdraw, transfer and transaction history, with health and info endpoints exposed.',
    ],
    tested: [
      'Exercised manually through the endpoints; the only automated test is the default context load.',
    ],
    tradeoffs: [
      'Reviewing it later, the transfer is the lesson: it saves two accounts without a transaction or locking, so a failure between saves or two concurrent transfers can corrupt balances. It also accepts negative amounts and transfers to the same account, and doesn’t record transfers in the history.',
    ],
    next: [
      'Wrap transfers in a transaction with optimistic locking, validate amounts and accounts, record both legs of a transfer, and add tests that prove balances reconcile after success and stay unchanged after failure.',
    ],
    stack: 'Java, Spring Boot 3.4, Spring Data JPA, PostgreSQL',
  },

  'fund-transfer': {
    context: [
      'A payment-initiation service built in a single day in April 2026 with Spring Boot, Kafka and MongoDB: an endpoint accepts a payment and publishes it, and a consumer debits the account if it is active and has funds.',
    ],
    problem: 'Accept payment requests quickly and process them asynchronously, rejecting invalid amounts up front.',
    wentWrong: [
      'Getting the stack to start took several rounds: the Java version, Compose port mappings, adding Kafka to Compose and excluding an unused vector-store auto-configuration.',
      'Late in the day I switched the endpoint to a synchronous debit, then reverted to the asynchronous Kafka design in the final commit.',
    ],
    options: [
      { name: 'Synchronous debit in the request', pros: 'Immediate result.', cons: 'Couples the API to the account store.' },
      { name: 'Publish to Kafka, debit in a consumer', chosen: true, pros: 'Fast acceptance and decoupled processing.', cons: 'The caller doesn’t learn the outcome.' },
    ],
    decision: [
      'Asynchronous processing, with amounts limited to two decimal places at the API and an account status check before debiting.',
    ],
    built: [
      'A payment-initiation endpoint that assigns a message id and publishes to a Kafka topic, and a consumer that debits the account and writes a completed transaction record.',
    ],
    tested: [
      'Run locally through Docker Compose; there are no automated tests beyond the default context load.',
    ],
    tradeoffs: [
      'What I’d change: balances are stored as floating point, the debit is an unlocked read-modify-write, there is no idempotency, and a failed message is dropped silently with no dead-letter topic or status for the caller. My later financial transaction project (May 2026) added idempotency keys, a dead-letter topic and integration tests.',
    ],
    next: [
      'Use BigDecimal, add idempotency and optimistic locking, a dead-letter topic, and a status endpoint for the caller.',
    ],
    stack: 'Java 17, Spring Boot, Spring Kafka, MongoDB, Docker Compose',
  },

  'sales-data-analyzer': {
    context: [
      'An early Spring Boot project from December 2023 for analyzing sales data by product, city and time period, backed by MySQL.',
    ],
    problem: 'Query sales records by product, time period and city through a REST API.',
    decision: [
      'A layered Spring application: a controller, services, and JPA repositories with custom JPQL queries over City, Product, Sales, Timeperiod and Users tables.',
    ],
    built: [
      'Endpoints for login, products, time periods, sales and city data, and a static login page.',
    ],
    tested: [
      'Only the default context-load test exists.',
    ],
    tradeoffs: [
      'Looking back at it as one of my first Spring projects, it shows what I learned to do differently: passwords are stored and compared in plain text, endpoints don’t require a real session, validation annotations never run, and money is stored as text. Every later backend on this page fixes at least one of those.',
    ],
    next: [
      'If I revisited it: hashed passwords with Spring Security, @Valid on requests, numeric types for money, and tests against a seeded database.',
    ],
    stack: 'Java 17, Spring Boot 3.2, Spring Data JPA, MySQL',
  },

  calculator: {
    context: [
      'A small Spring Boot exercise from March 2026: an addition endpoint with separate request and response types, plus a raw JDBC experiment against an in-memory H2 database.',
    ],
    problem: 'Practice the request-to-response path in Spring and plain JDBC without a framework layer.',
    decision: [
      'Separate request and response classes so the API contract is explicit.',
    ],
    built: [
      'POST /api/add returning both inputs, the sum and a status, and a standalone JDBC class.',
    ],
    tested: [
      'Only the default context-load test.',
    ],
    tradeoffs: [
      'A quick review shows the HTML form posts form data to a different path than the JSON endpoint, so the page and the API don’t connect; integer addition can overflow; and the JDBC insert is never executed. Small project, useful lessons.',
    ],
    next: [
      'Point the form at /api/add with JSON, use long or BigDecimal, and add endpoint tests for overflow and invalid input.',
    ],
    stack: 'Java, Spring Boot 4, H2, JDBC',
  },

  'swastha-sanchar': {
    context: [
      'A 2025 wellness app project, designed to connect people through community physical and mental wellness activities with a culturally sensitive approach. The project went through a written proposal and Figma wireframes before the Android build.',
    ],
    problem: 'Make wellness social: help people find and join activities with others rather than tracking goals alone.',
    decision: [
      'Native Android with Jetpack Compose and Navigation Compose, with routes defined in one place.',
    ],
    built: [
      'The sign-in screen is fully built in Compose, with navigation to home, registration, create and profile destinations. Those four screens are placeholders, and the designed features (community feed, events, notifications, Firebase back end) are in the proposal and wireframes rather than in code.',
    ],
    tested: [
      'A debug APK is in the repository. There are no tests beyond the Android templates.',
    ],
    tradeoffs: [
      'This is a design-stage project with one real screen. I’m listing it for the research and design process, not as a finished app.',
    ],
    next: [
      'Implement the feed and events with Firebase, add credential checks to sign-in, and add content descriptions for accessibility.',
    ],
    stack: 'Kotlin, Jetpack Compose, Material 3, Navigation Compose, Coil',
  },

  'react-task-manager': {
    context: [
      'A small React and Vite to-do app from August 2025, deployed to GitHub Pages.',
    ],
    problem: 'Add, complete and delete tasks with predictable state updates.',
    wentWrong: [
      'The first GitHub Pages deploy loaded a blank page because the Vite base path was set to the full repository URL; setting it to the repository subpath fixed it.',
      'Styles didn’t apply until the Tailwind Vite plugin was added.',
    ],
    decision: [
      'One state array of {id, text, completed} with immutable updates (map to toggle, filter to delete), and a guard that ignores empty or whitespace-only tasks.',
    ],
    built: [
      'A single-component app with add, complete and delete, deployed with a 404 fallback so the page survives refreshes on GitHub Pages.',
    ],
    tested: [
      'Manual checks, shown in the screenshots. No automated tests.',
    ],
    tradeoffs: [
      'Tasks are kept in memory only, so a refresh clears them. Saving to localStorage, a form so Enter submits, and accessible labels for each checkbox are the obvious next steps.',
    ],
    stack: 'React 19, Vite, Tailwind CSS, GitHub Pages',
  },

  'android-coursework': {
    context: [
      'Coursework from fall 2024: Kotlin language lessons and an Android midterm app.',
    ],
    problem: 'Learn Kotlin fundamentals and ship a small, robust Android app.',
    decision: [
      'For the midterm, a single-screen circle-area calculator that refuses bad input: a decimal-only keyboard, a message for empty input, and a caught number-format error instead of a crash.',
    ],
    built: [
      'The midterm app (radius input, calculate and reset) with an APK, screen recording and screenshots, and Kotlin lessons covering inheritance, interfaces and delegation, data and enum classes, companion objects, lambdas and default arguments.',
    ],
    tested: [
      'Recorded working on a device; template tests only.',
    ],
    tradeoffs: [
      'The app uses 3.14 instead of Math.PI, so results are about 0.05% off — a small thing I’d fix first.',
    ],
    stack: 'Kotlin, Java, Android (AppCompat, Material)',
  },

  'first-android-app': {
    context: [
      'My first Android app (September 2024), built from the Basic Views template to learn the native development loop.',
    ],
    problem: 'Understand activities, fragments, navigation and view binding by changing a working app.',
    decision: [
      'Fragment navigation with a navigation graph and view binding, clearing the binding in onDestroyView to avoid leaks.',
    ],
    built: [
      'Two fragments connected through a navigation graph, a toolbar and floating action button, a toast and log on navigation, and a custom Snackbar.',
    ],
    tested: [
      'Run on an emulator; template tests only.',
    ],
    tradeoffs: [
      'It declares location and notification permissions it never uses; removing unused permissions is the first cleanup.',
    ],
    stack: 'Java, Android, Navigation component, View Binding',
  },

  'portfolio-site': {
    context: [
      'This site. It started in April 2025 as a template portfolio, was rebuilt responsively in August 2025, redesigned in September 2026, and in December 2026 grew the in-depth case studies you are reading.',
    ],
    problem: 'A project card can say what I built but not why, what went wrong, or how I know it works. Reviewers care most about those.',
    wentWrong: [
      'Template leftovers caused real bugs: a class-name typo in the timeline and a component using class instead of className, which rendered decorative shapes unstyled.',
      'Re-reviewing every project against its repository in December 2026, I found cards that claimed more than the code did (for example a to-do app described as persisting to local storage). I corrected them, and added this rule: a case study only states what the code, commits or test results show.',
    ],
    options: [
      { name: 'Add a router library', pros: 'Standard routing.', cons: 'GitHub Pages can’t rewrite unknown paths, so deep links 404 without workarounds.' },
      { name: 'Hash-based routes (#/projects/<slug>)', chosen: true, pros: 'Deep links work on static hosting with no server; no extra dependency.', cons: 'Less clean URLs.' },
    ],
    decision: [
      'Hash routes, one data model that merges each project card with its long-form study, and a consistent section order for every case study: context, what went wrong, options weighed, how I decided, what I built, how I tested it, trade-offs, next.',
    ],
    built: [
      'A React single-page site with a filterable project grid, a timeline, dark mode, and case-study pages that set the page title, scroll to the top and move focus to the heading for screen-reader users.',
    ],
    tested: [
      'Four automated tests: a project card links to its study, a direct link opens it with a way back, an unknown link shows a not-found page, and every one of the 22 case-study links opens a complete page with its problem, decision and testing sections. CI runs the tests and a production build on every push.',
    ],
    tradeoffs: [
      'Deployment is a manual step from a clean copy rather than part of CI, so draft files in the working folder can never be published by accident.',
    ],
    stack: 'React 19, framer-motion, Testing Library, GitHub Actions, GitHub Pages',
  },
};

export default deepStudiesMore;
