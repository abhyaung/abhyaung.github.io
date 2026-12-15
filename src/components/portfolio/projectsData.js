import Work1 from "../../assets/threat-detection.svg";
import Work2 from "../../assets/carpool-logo.svg";
import Work3 from "../../assets/rag-engine.png"; // Add a screenshot for this!
import Work4 from "../../assets/Moveasy.png";
import Work5 from "../../assets/sales-analyzer.svg"; // Add a screenshot for this!
import Work6 from "../../assets/banking-api.svg"; // Add a screenshot for this!
import Work7 from "../../assets/todo-list.png"; // Add a screenshot for this!
import Work8 from "../../assets/Logo.jpg"; // Swastha Sanchar
import Work9 from "../../assets/calculator.svg"; // Add a screenshot for this!
import Work10 from "../../assets/ai-nlp.svg"; // AI Quote Generator
import Work11 from "../../assets/price-1.svg"; // Mortgage Qualification API
import Work12 from "../../assets/dunkin-dashboard.svg"; // Dunkin Store Dashboard



const Menu = [
  {
    id: 15,
    slug: "toolbox-faq",
    image: Work10,
    title: "Toolbox FAQ and Foreman",
    category: "AI & ML",
    description: "A role-aware help center and assistant for a suite of tools used by trades businesses.",
  },
  {
    id: 16,
    slug: "hey-goose-voice",
    image: Work5,
    title: "Hey Goose: Hands-Free Voice AI for Drivers",
    category: "AI & ML",
    demo: "https://www.heygoose.app/",
    description:
      "Wake word, voice interruption and low-latency spoken replies for technicians on the road, built without a paid speech SDK or a new app-store release. False cut-offs under road noise went from 8/8 to 0/5, and the median wait to first audio fell by 0.75 s.",
  },
  {
    id: 14,
    slug: "goose-call-intelligence",
    image: Work5,
    title: "Goose AI Call Intelligence",
    category: "AI & ML",
    demo: "https://www.heygoose.app/",
    description:
      "Build features for a production AI sales-coaching platform that turns field-call audio into transcripts, LLM-scored coaching and operational follow-ups. Work spans real-time services, Redis and BullMQ workers, Deepgram and ElevenLabs voice pipelines, PostgreSQL, multi-tenant authorization, and native Android/iOS capture.",
  },
  {
    id: 13,
    slug: "dunkin-dashboard",
    image: Work12,
    title: "Dunkin' Store Dashboard",
    category: "Front-End",
    link: "https://github.com/abhyaung/dunkin-dashboard",
    demo: "https://abhyaung.github.io/dunkin-dashboard/",
    description:
      "Built a per-store analytics dashboard for a 3-branch Dunkin' franchise with React, Vite and Recharts. Each store view breaks down cost of goods, payroll, rent and utilities against turnover and profit, and flags trending vs underperforming products to guide ordering. Includes CSV import to load real inventory, earnings and payroll data.",
  },
  {
    id: 11,
    slug: "ai-quote-generator",
    image: Work10,
    title: "AI Quote Generator",
    category: "AI & ML",
    link: "https://github.com/abhyaung/AI_Quote_generator",
    demo: "https://ai-quote-generator-sigma.vercel.app/",
    description:
      "One-day prototype that turns a plain-English job description into an itemized quote with Gemini. The case study covers why I moved the model call server-side after finding the key in the browser bundle, and why the version I would ship computes totals in code.",
  },
  {
    id: 12,
    slug: "mortgage-eligibility-analyzer",
    image: Work11,
    title: "Mortgage Eligibility Analyzer",
    category: "AI & ML",
    link: "https://github.com/abhyaung/Mortgage_request_application_analyzer",
    demo: "https://mortgage-request-application-analyz.vercel.app",
    description:
      "Next.js and Gemini prototype that estimates maximum mortgage eligibility and rates a requested amount. I red-teamed it: one injected sentence flipped a $900K REJECTED into APPROVED. The case study explains why, and a v2 design where code decides and the model only explains.",
  },
  {
    id: 10,
    slug: "field-to-invoice",
    image: "https://www.svgrepo.com/show/395618/mic.svg",
    title: "Field-to-Invoice AI Extractor",
    category: "AI & ML",
    link: "https://github.com/abhyaung/field-to-invoice-mvp",
    description:
      "Privacy-first FastAPI service that turns spoken or typed job notes into a schema-validated invoice using a local model and local Whisper, with no cloud APIs. The case study covers ten design options I weighed, the bugs I hit (including numbers merging across chat turns), and the CI test suite.",
  },
  {
    id: 1,
    slug: "threat-identifier",
    image: Work1,
    title: "Threat Identifier (BERT NLP)",
    category: "AI & ML",
    link: "https://github.com/abhyaung/Threat-Detecting-AI-Model",
    description:
      "Solo project: fine-tuned bert-base-uncased to flag toxic and threatening comments. F1 0.79 (precision 0.83, recall 0.75) on a held-out dev set, with the checkpoint chosen by validation loss. Live as a Docker and Streamlit demo on Hugging Face Spaces.",
  },
  {
    id: 2,
    slug: "local-rag-engine",
    image: Work3,
    title: "Local RAG Inference Engine",
    category: "AI & ML",
    link: "https://github.com/abhyaung/local-rag-inference-engine",
    description:
      "Engineered a completely local AI chat system utilizing Llama-3 and FastAPI. Implemented Retrieval-Augmented Generation (RAG) for secure, offline document querying and high-speed semantic search.",
  },
  {
    id: 3,
    slug: "rideease",
    image: Work2,
    title: "RideEase - Carpooling Platform",
    category: "Full-Stack",
    link: "https://github.com/abhyaung/RideEase",
    description:
      "Architected a full-stack MERN application connecting commuters. Integrated the Google Maps API for spatial route matching and Stripe API for secure, real-time payment processing.",
  },
  {
    id: 4,
    slug: "moveeasy",
    image: Work4,
    title: "MoveEasy",
    category: "Full-Stack",
    link: "https://github.com/abhyaung/MoveEasy",
    demo: "https://abhyaung.github.io/MoveEasy/",
    description:
      "Developed a flexible, pay-as-you-go moving and delivery platform. Features a dynamic pricing engine based on distance and weight, empowering small businesses with scalable delivery infrastructure.",
  },
  {
    id: 5,
    slug: "sales-data-analyzer",
    image: Work5,
    title: "Sales Data Analyzer",
    category: "Backend",
    link: "https://github.com/abhyaung/SalesDataAnalyzer",
    description:
      "Built a robust backend data analysis tool utilizing the Spring framework to process, evaluate, and extract critical business insights from large-scale sales datasets.",
  },
  {
    id: 6,
    slug: "core-banking-api",
    image: Work6,
    title: "Core Banking API",
    category: "Backend",
    link: "https://github.com/abhyaung/banking-api",
    description:
      "Designed a secure RESTful API simulating core financial transactions, encompassing account management, encrypted user authentication, and transactional state management.",
  },
  {
    id: 7,
    slug: "swastha-sanchar",
    image: Work8,
    title: "Swastha Sanchar",
    category: "Android",
    link: "https://github.com/abhyaung/Swastha-Sanchar",
    description:
      "Developed a holistic wellness Android application designed to foster community-based physical and mental wellness. Features native UI/UX design and goal-tracking systems.",
  },
  {
    id: 8,
    slug: "react-task-manager",
    image: Work7,
    title: "React Task Manager",
    category: "Front-End",
    link: "https://github.com/abhyaung/To-Do-List",
    demo: "https://abhyaung.github.io/To-Do-List/",
    description:
      "Built a responsive, feature-rich task management UI using React and Tailwind CSS. Implemented advanced state management and local storage persistence for a seamless user experience.",
  },
  {
    id: 9,
    slug: "calculator",
    image: Work9,
    title: "Java Calculator",
    category: "Backend",
    link: "https://github.com/abhyaung/Calculator",
    description:
      "A Java and Maven calculator project with application and test source trees.",
  },
];

export default Menu;
