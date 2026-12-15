import projects from './projectsData';
import deepStudies from './deepStudies';
import deepStudiesMore from './deepStudiesMore';

const stories = {
  'toolbox-faq': {
    problem: 'A help-guide search could miss the instructions needed to answer a question. More detailed examples existed, but they were spread across products and written for different roles. Giving every example to the answer model could put unrelated or inaccessible steps in its response.',
    decision: 'I kept the guide-first path for strong matches and added a fallback to retrieve a small set of examples when the guides were weak. I filtered by the viewer’s product access and role before ranking. That preserved the simpler path for ordinary questions and kept irrelevant instructions out of the model context.',
    built: 'I built the FAQ retrieval flow, kept source attribution on generated answers, and preserved guide-based or human-support fallbacks. Separately, I extended the Foreman assistant across connected products and grounded company-metric answers in the figures the dashboards already compute.',
    tested: 'I compared retrieval on 60 labeled questions across several products and roles. Correct-source selection improved from 41/60 to 55/60. Of the 14 questions the guides missed, the fallback retrieved the right source for 11. I also added automated checks for source filtering, fallback behavior, and rejection of citations outside the provided context.',
    next: 'The thresholds were tuned on those same examples, so this was an internal retrieval benchmark. A fresh holdout and a human review of answer correctness and usefulness would test whether the gain generalizes.',
    example: ['Illustrative question', '“How can I see the coaching feedback from my latest practice call?”', 'A general guide can point to practice. The fallback can look for instructions matching the viewer’s product and role and attach the relevant source to the answer.'],
    metrics: [['41/60', 'Correct source before'], ['55/60', 'Correct source after']],
  },
  'goose-call-intelligence': {
    problem: 'Real-time coaching needs both sides of a call, but customers already had phone workflows. Capture also needed to hold up when the browser lost focus or the device locked.',
    decision: 'I separated the browser audio sources into two lanes so we could integrate with the existing phone workflow. Streaming gave downstream transcription and coaching a live input while keeping capture and analysis independently diagnosable.',
    built: 'I worked on browser audio capture and streaming, real-time transcription, and an LLM workflow that identifies price objections and suggests responses. The platform also includes a native mobile recording path.',
    tested: 'I validated browser capture and streaming in a 522-second background-tab and screen-lock test. The run measured 99.9% audio throughput with zero dropouts. It was a scoped reliability check of the audio pipeline.',
    next: 'Extend the test matrix across browsers, devices, interruptions, and weak networks. Measure transcription and coaching quality separately from audio delivery.',
    metrics: [['522 sec', 'Reliability test duration'], ['99.9%', 'Audio throughput in that test']],
  },
  'dunkin-dashboard': {
    problem: 'A three-store operator needs to see each location’s costs and margins without mixing the stores or maintaining several conflicting calculations.',
    decision: 'I built separate store views from a shared data and calculation model so turnover, cost of goods, and profit use the same definitions across the dashboard.',
    built: 'The React and Vite dashboard includes cost breakdowns, six-month turnover trends, and product-level revenue and profit. Item and monthly cost inputs drive the derived figures.',
    tested: 'The repository includes a live demo and screenshot. For a quantitative check, use a small fixture with known quantities, prices, and costs, then reconcile the calculated KPIs independently. No results from that calculation test are recorded here.',
  },
  'ai-quote-generator': {
    problem: 'Turning a rough job description into an itemized quote takes time, especially when several kinds of costs and terms need to be recorded.',
    decision: 'I used an LLM to prepare a structured draft and rendered it as a readable estimate with separate sections for labor, materials, and payment terms.',
    built: 'The React and Vite prototype uses Gemini for estimate generation and Markdown tables for the draft output.',
    tested: 'The repository shows examples of the form and generated quotes and links to a demo. A useful next validation would compare totals against hand calculations and check whether missing inputs are clearly marked. The project does not establish pricing accuracy.',
  },
  'mortgage-eligibility-analyzer': {
    problem: 'An applicant can want both an estimated borrowing ceiling and feedback on the particular amount they are considering.',
    decision: 'I gave those two questions separate outputs so the prototype can display a range estimate and explain its assessment of a requested amount.',
    built: 'The Next.js and TypeScript demonstration uses Gemini and presents a financial-profile form alongside the resulting assessment.',
    tested: 'The repository documents the input and output screens. The published examples demonstrate the interaction. Accuracy against a lender’s underwriting rules has not been established, and the tool is a demonstration.',
  },
  'field-to-invoice': {
    problem: 'Field technicians describe completed work in free-form language, while invoicing systems need structured and calculable line items.',
    decision: 'I separated extraction from the clients and used local inference for dictation. Pydantic validation at the API boundary gives downstream consumers a predictable structure even when the input is messy.',
    built: 'The Python and FastAPI service uses Ollama and exposes an extraction API used by a web UI and CLI. Local speech recognition supports audio input.',
    tested: 'The repository contains automated tests and CI, and the linked recording demonstrates the extraction flow end to end. A next evaluation would measure missing or incorrect amounts across a labeled set of synthetic invoices.',
    example: ['Example input', '“Replaced a copper valve, $45 in parts, 2 hours labor at $120 per hour.”', 'The expected invoice has separate parts and labor lines, with a pre-tax subtotal of $285.'],
    evidence: [['Extraction recording', 'https://github.com/abhyaung/field-to-invoice-mvp/blob/main/video%26photo/recordingOfWorkingProject.mov']],
  },
  'threat-identifier': {
    problem: 'Text moderation needs to distinguish genuinely threatening or abusive language from ordinary phrases containing similar words.',
    decision: 'I fine-tuned BERT for text classification and packaged the model in a small app so the benchmark could be supplemented with examples of what it gets wrong.',
    built: 'The public project includes the training material, a containerized Streamlit interface, and a hosted model demo.',
    tested: 'On 600 held-out comments the kept checkpoint scored F1 0.79 (precision 0.83, recall 0.75). The repository also documents false negatives on implicit insults and false positives when figurative wording sounds violent.',
    next: 'Report per-class precision and recall and compare errors on a separate set of context-dependent examples.',
    evidence: [['Model demo', 'https://huggingface.co/spaces/CPU2516/threat-detecting-ai']],
  },
  'local-rag-engine': {
    problem: 'Document question answering needs relevant context, and personal documents can be unsuitable for uploading to a hosted service.',
    decision: 'I used a local vector store and a local inference model.',
    built: 'FastAPI handles requests, ChromaDB retrieves local context, Ollama runs Llama 3.2, and Streamlit provides the client.',
    tested: 'The repository documents the flow and shows the interface in use. Its screenshots are qualitative evidence. Retrieval accuracy, latency, and concurrency would need separate benchmarks.',
  },
  rideease: {
    problem: 'A carpooling workflow needs to connect riders and drivers by location and seat availability, then take a selected ride through booking.',
    decision: 'I structured the experience around rider and owner roles and used map-based discovery. A simulated payment path made it possible to exercise the booking experience during development.',
    built: 'The project covers ride search, filtering, routing, booking, and a Stripe-related payment integration. The repository includes separate client and server folders.',
    tested: 'Project screenshots and a presentation document the user journeys. A regression pass should cover last-seat contention, failed payments, and retry handling. No production payment validation is claimed here.',
  },
  moveeasy: {
    problem: 'Delivery quotes can be opaque when moving a small parcel and a large shipment through the same workflow.',
    decision: 'I used weight and distance as explicit pricing inputs so users can understand which parts of the job influence its estimate.',
    built: 'The project contains a React frontend, backend, and screens for booking, account access, and shipment management.',
    tested: 'The repository documents the flow with screenshots. The next useful test is a table of hand-calculated quotes covering zero or missing inputs, unit conversions, and boundary weights.',
  },
  'sales-data-analyzer': {
    problem: 'Raw sales records need a repeatable analysis path before the results can be consumed by another component.',
    decision: 'I organized the prototype as a Spring and Maven application to separate the analysis service from the rest of the application structure.',
    built: 'The public repository contains the Java sales analysis project and its Maven build wrapper.',
    tested: 'I can point to the source and build setup. A public test run and dataset benchmark are not documented. Reconciliation against a small hand-checked sales fixture would be the first validation.',
  },
  'core-banking-api': {
    problem: 'A banking API needs to handle account state and transfers through consistent server-side operations.',
    decision: 'I split account operations from the transfer workflow and used JPA with PostgreSQL for persistent account data.',
    built: 'The public commit history shows incremental delivery from account persistence and CRUD to a transfer endpoint and transaction handling.',
    tested: 'The source and commit history show the implementation. A transfer invariant test should prove that the two balances reconcile after a successful transfer and stay unchanged after a failed one.',
  },
  'swastha-sanchar': {
    problem: 'Wellness habits, community updates, and local events can be difficult to follow when they live in separate experiences.',
    decision: 'I used a native Android interface with managed identity and data services so the prototype could concentrate on profiles, social activity, and events.',
    built: 'The Kotlin project uses Jetpack Compose with navigation; the feed, events and notifications are designed but not yet built.',
    tested: 'The repository includes a debug APK. These illustrate the built experience. Sign-in recovery, permission boundaries, and notification behavior across Android versions would need additional device checks.',
  },
  'react-task-manager': {
    problem: 'A small task list still needs coherent behavior when users add, complete, or remove entries, including when the input is blank.',
    decision: 'I represented each task as an ID, text, and completion state in React. A single state model keeps rendering and edits straightforward.',
    built: 'The React and Vite app provides task controls and a responsive interface. The commit history also records a Tailwind fix and GitHub Pages setup.',
    tested: 'The repository includes screenshots and documents the blank-input guard. A focused regression would add whitespace-only input, toggle one task, and verify that removing it leaves the others unchanged.',
  },
  calculator: {
    problem: 'Arithmetic behavior needs to be kept separate from assumptions made by a user interface.',
    decision: 'The linked public repository is a Java and Maven calculator project. The Java source and test trees give it a structure for checking arithmetic behavior at the application boundary.',
    built: 'The source and Maven wrapper are available in the public repository.',
    tested: 'A test directory is present. Historical pass counts are not documented here. Basic operations, negative operands, and invalid inputs are the first cases I would verify.',
  },
};

const githubStudies = [
  {
    slug: 'onair-control-panel', title: 'OnAir Control Panel', category: 'Systems',
    description: 'A local-network companion that puts meeting controls on a spare tablet.',
    repository: 'onair-control-panel',
    problem: 'During a meeting it is easy to lose track of live mic and camera state. A second screen can keep controls visible while the meeting window stays focused.',
    decision: 'Use a local agent and browser control panel. The agent drives the meeting app’s own controls, and keeping the control channel on the LAN avoids an account or hosted relay.',
    built: 'The repository includes a browser panel, a protocol, macOS and Windows agents, and support for meeting audio and video controls alongside brightness and volume.',
    tested: 'The README shows the panel on an iPad and describes the macOS setup. It explicitly marks the Windows agent as unrun. Cross-platform support remains a validation item.',
  },
  {
    slug: 'financial-transaction-project', title: 'Financial Transaction Project', category: 'Backend',
    description: 'A Spring Boot prototype for event-driven transaction processing.',
    repository: 'financialTransactionProject',
    problem: 'Transaction processing needs a boundary between HTTP validation, durable state, and asynchronous messages.',
    decision: 'The Maven project combines Spring Boot, MongoDB, Kafka, and container-based local setup to exercise those boundaries in one prototype.',
    built: 'The public repository provides a Dockerfile, Compose setup, Java source, and dependencies for validation, messaging, and persistence.',
    tested: 'The build declares JUnit and Kafka and MongoDB Testcontainers dependencies. A successful historical test run is not documented here. A valuable check would cover a broker restart during transaction handling.',
  },
  {
    slug: 'fund-transfer', title: 'Fund Transfer', category: 'Backend',
    description: 'A Java project centered on the fund-transfer workflow.',
    repository: 'fundtranser',
    problem: 'Moving funds between accounts requires both sides of a transfer to remain consistent even when a request fails.',
    decision: 'I scoped this Java and Maven exercise to the transfer domain, with a Compose configuration to make local setup repeatable.',
    built: 'The repository contains the application source, Maven wrapper, and Compose file. Its history records incremental fixes and updates.',
    tested: 'Public commit notes mention bug fixes without recording the inputs or assertions. Insufficient funds, failed writes, and duplicate requests are the first cases to reproduce.',
  },
  {
    slug: 'android-coursework', title: 'Android Coursework', category: 'Android',
    description: 'Kotlin lesson exercises and a midterm project in one repository.',
    repository: 'remotefall2024',
    problem: 'Learning Android involves isolating one concept at a time before combining it with other application behavior.',
    decision: 'I kept lessons and the midterm in separate directories so each exercise can be explored independently.',
    built: 'The repository contains Kotlin lessons, test exercises, a midterm submission, and a Gradle wrapper.',
    tested: 'The repository structure records the exercises. A reproducible validation would build each intended module separately and run the relevant app in an emulator.',
  },
  {
    slug: 'first-android-app', title: 'First Android Basic App', category: 'Android',
    description: 'A small native Android starter project.',
    repository: 'FirstAndroidBasicApp',
    problem: 'The first hurdle in native Android development is getting the application and build setup working together.',
    decision: 'I kept the scope small and used a standard Gradle app module to practice the native development loop.',
    built: 'The public code includes a Java Android app module and a Gradle wrapper.',
    tested: 'The public README gives the title without a device or test report. Build and cold-launch checks on an emulator are the natural starting points.',
  },
  {
    slug: 'portfolio-site', title: 'Engineering Portfolio', category: 'Front-End',
    description: 'The site that connects project summaries to the implementation and evidence behind them.',
    repository: 'abhyaung.github.io',
    problem: 'A short project card gives readers an overview but leaves little room to explain difficult technical decisions.',
    decision: 'Keep the project grid for scanning and use deep links that open each case study directly on the existing static host.',
    built: 'The React portfolio includes a filterable grid, responsive layouts, and linked case studies in the same visual style.',
    tested: 'The portfolio test suite covers the Toolbox card link, direct access to its case study, and recovery from an unknown link.',
  },
];

export const additionalStudies = githubStudies.map(({ repository, ...study }) => ({
  ...study, ...deepStudiesMore[study.slug], link: `https://github.com/abhyaung/${repository}`,
}));

export const allStudies = [
  ...projects.map((project) => ({ ...project, ...stories[project.slug], ...deepStudies[project.slug], ...deepStudiesMore[project.slug] })),
  ...additionalStudies,
];

export const getCaseStudy = (slug) => allStudies.find((study) => study.slug === slug);
export const caseStudyHref = (slug) => `#/projects/${slug}`;
