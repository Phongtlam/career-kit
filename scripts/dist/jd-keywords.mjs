#!/usr/bin/env node
import { createRequire as __createRequire } from "node:module";
const require = __createRequire(import.meta.url);

// src/jd-keywords.ts
import { readFileSync as readFileSync2 } from "node:fs";

// src/lib/cli.ts
import { realpathSync } from "node:fs";
import { parseArgs as nodeParseArgs } from "node:util";
import { fileURLToPath } from "node:url";
var EXIT = { ok: 0, rejected: 1, usage: 2, runtime: 3 };
function isMain(metaUrl) {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
var UsageError = class extends Error {
};
var withUsage = (message, usage) => new UsageError(usage ? `${message}
${usage}` : message);
function parseArgs(argv, spec = {}) {
  const options = {};
  for (const name of spec.string ?? []) options[name] = { type: "string" };
  for (const name of spec.boolean ?? []) options[name] = { type: "boolean" };
  for (const name of spec.multiple ?? []) options[name] = { type: "string", multiple: true };
  let parsed;
  try {
    parsed = nodeParseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (err) {
    throw withUsage(err.message, spec.usage);
  }
  const { min = 0, max = Number.POSITIVE_INFINITY } = spec.positionals ?? {};
  if (parsed.positionals.length < min || parsed.positionals.length > max) throw withUsage("wrong number of arguments", spec.usage);
  const result = { strings: {}, flags: {}, lists: {}, positionals: parsed.positionals };
  for (const [name, value] of Object.entries(parsed.values)) {
    if (Array.isArray(value)) result.lists[name] = value;
    else if (typeof value === "string") result.strings[name] = value;
    else if (value === true) result.flags[name] = true;
  }
  return result;
}
async function execute(body) {
  try {
    return await body();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(err instanceof UsageError ? message : `\u2718 ${message}`);
    return err instanceof UsageError ? EXIT.usage : EXIT.runtime;
  }
}
async function runMain(main2) {
  process.exitCode = await execute(() => main2(process.argv.slice(2)));
}

// ../references/skills-dictionary.json
var skills_dictionary_default = {
  _description: "Curated skill and tool terms for jd-keywords. Each entry is [canonical, ...aliases]. Names listed in caseSensitive only match with that exact capitalisation (to avoid common words like 'go' or 'lead').",
  caseSensitive: [
    "AI",
    "AWS",
    "Analytics",
    "Astro",
    "BDD",
    "Billing",
    "Bun",
    "C",
    "CI",
    "CRM",
    "Creativity",
    "DDD",
    "Deno",
    "E2E",
    "EC2",
    "ECS",
    "EKS",
    "ERP",
    "Editing",
    "Express",
    "GA4",
    "GCP",
    "GTM",
    "Go",
    "Growth",
    "IAM",
    "IaC",
    "IoT",
    "JWT",
    "Java",
    "KPIs",
    "LLM",
    "LLMs",
    "Lambda",
    "Leadership",
    "Lean",
    "Linear",
    "Logistics",
    "ML",
    "Metabase",
    "NLP",
    "Node",
    "Notion",
    "OKRs",
    "OOP",
    "ORM",
    "Operations",
    "Oracle",
    "Ownership",
    "PMP",
    "PR",
    "PRD",
    "PWA",
    "Persona",
    "Phoenix",
    "Pricing",
    "Procurement",
    "QA",
    "R",
    "RAG",
    "REST",
    "RPA",
    "Rails",
    "Remix",
    "Ruby",
    "Rust",
    "S3",
    "SAFe",
    "SEM",
    "SEO",
    "SRE",
    "SSO",
    "SSR",
    "Sales",
    "Security",
    "Spark",
    "Swift",
    "TDD",
    "TS",
    "UI",
    "UX",
    "Vue",
    "WASM",
    "Waterfall",
    "a11y",
    "gRPC",
    "k8s"
  ],
  categories: {
    languages: [
      [
        "TypeScript",
        "TS"
      ],
      [
        "JavaScript",
        "JS",
        "ECMAScript",
        "ES6"
      ],
      [
        "Python"
      ],
      [
        "Java"
      ],
      [
        "Kotlin"
      ],
      [
        "Swift"
      ],
      [
        "Objective-C"
      ],
      [
        "Go",
        "Golang"
      ],
      [
        "Rust"
      ],
      [
        "C"
      ],
      [
        "C++",
        "CPP"
      ],
      [
        "C#",
        "CSharp"
      ],
      [
        "Ruby"
      ],
      [
        "PHP"
      ],
      [
        "Scala"
      ],
      [
        "Elixir"
      ],
      [
        "Erlang"
      ],
      [
        "Haskell"
      ],
      [
        "Clojure"
      ],
      [
        "Dart"
      ],
      [
        "R"
      ],
      [
        "MATLAB"
      ],
      [
        "Perl"
      ],
      [
        "Lua"
      ],
      [
        "Bash",
        "Shell scripting"
      ],
      [
        "PowerShell"
      ],
      [
        "SQL",
        "T-SQL"
      ],
      [
        "HTML",
        "HTML5"
      ],
      [
        "CSS",
        "CSS3"
      ],
      [
        "Sass",
        "SCSS"
      ],
      [
        "Solidity"
      ],
      [
        "Groovy"
      ],
      [
        "F#"
      ],
      [
        "Julia"
      ],
      [
        "Zig"
      ],
      [
        "COBOL"
      ],
      [
        "Visual Basic",
        "VB.NET"
      ],
      [
        "Assembly"
      ]
    ],
    frontend: [
      [
        "React",
        "React.js",
        "ReactJS"
      ],
      [
        "Next.js",
        "NextJS"
      ],
      [
        "Vue",
        "Vue.js",
        "VueJS"
      ],
      [
        "Nuxt",
        "Nuxt.js"
      ],
      [
        "Angular",
        "AngularJS"
      ],
      [
        "Svelte",
        "SvelteKit"
      ],
      [
        "Remix"
      ],
      [
        "Gatsby"
      ],
      [
        "Astro"
      ],
      [
        "Redux"
      ],
      [
        "MobX"
      ],
      [
        "Zustand"
      ],
      [
        "React Query",
        "TanStack Query"
      ],
      [
        "Tailwind CSS",
        "Tailwind"
      ],
      [
        "Bootstrap"
      ],
      [
        "Material UI",
        "MUI"
      ],
      [
        "Styled Components"
      ],
      [
        "Webpack"
      ],
      [
        "Vite"
      ],
      [
        "Rollup"
      ],
      [
        "Babel"
      ],
      [
        "Storybook"
      ],
      [
        "jQuery"
      ],
      [
        "Web Components"
      ],
      [
        "WebAssembly",
        "WASM"
      ],
      [
        "Three.js"
      ],
      [
        "D3",
        "D3.js"
      ],
      [
        "Responsive Design"
      ],
      [
        "Progressive Web Apps",
        "PWA"
      ],
      [
        "Web Performance",
        "Core Web Vitals",
        "Lighthouse",
        "Performance Optimization",
        "page performance"
      ],
      [
        "Accessibility",
        "a11y",
        "WCAG",
        "web accessibility",
        "ARIA"
      ],
      [
        "Design Systems",
        "design system",
        "component library"
      ],
      [
        "Micro-frontends",
        "microfrontends"
      ],
      [
        "SSR",
        "server-side rendering"
      ],
      [
        "Browser Extensions"
      ]
    ],
    backend: [
      [
        "Node.js",
        "Node",
        "NodeJS"
      ],
      [
        "Express",
        "Express.js"
      ],
      [
        "NestJS"
      ],
      [
        "Fastify"
      ],
      [
        "Deno"
      ],
      [
        "Bun"
      ],
      [
        "Django"
      ],
      [
        "Flask"
      ],
      [
        "FastAPI"
      ],
      [
        "Spring",
        "Spring Boot"
      ],
      [
        "Ruby on Rails",
        "Rails"
      ],
      [
        "Laravel"
      ],
      [
        "ASP.NET",
        ".NET",
        "dotnet"
      ],
      [
        "Phoenix"
      ],
      [
        "gRPC"
      ],
      [
        "GraphQL",
        "Apollo"
      ],
      [
        "REST",
        "RESTful",
        "REST APIs"
      ],
      [
        "WebSockets"
      ],
      [
        "OpenAPI",
        "Swagger"
      ],
      [
        "Microservices",
        "microservice"
      ],
      [
        "Event-Driven Architecture",
        "event driven"
      ],
      [
        "Message Queues",
        "RabbitMQ"
      ],
      [
        "Kafka",
        "Apache Kafka"
      ],
      [
        "Serverless"
      ],
      [
        "API Design"
      ],
      [
        "OAuth",
        "OAuth2"
      ],
      [
        "JWT"
      ],
      [
        "SSO",
        "single sign-on"
      ],
      [
        "Authentication"
      ],
      [
        "Backend",
        "back end",
        "back-end"
      ],
      [
        "Full-Stack",
        "full stack",
        "fullstack"
      ],
      [
        "Front-End",
        "frontend",
        "front end"
      ]
    ],
    mobile: [
      [
        "Android"
      ],
      [
        "iOS"
      ],
      [
        "React Native"
      ],
      [
        "Flutter"
      ],
      [
        "SwiftUI"
      ],
      [
        "Jetpack Compose"
      ],
      [
        "Xamarin"
      ],
      [
        "Ionic"
      ],
      [
        "Mobile Development"
      ]
    ],
    cloud: [
      [
        "AWS",
        "Amazon Web Services"
      ],
      [
        "Azure",
        "Microsoft Azure"
      ],
      [
        "GCP",
        "Google Cloud",
        "Google Cloud Platform"
      ],
      [
        "Kubernetes",
        "k8s"
      ],
      [
        "Docker",
        "containers",
        "containerization"
      ],
      [
        "Terraform"
      ],
      [
        "Ansible"
      ],
      [
        "Pulumi"
      ],
      [
        "CloudFormation"
      ],
      [
        "Helm"
      ],
      [
        "Istio"
      ],
      [
        "Lambda",
        "AWS Lambda"
      ],
      [
        "S3"
      ],
      [
        "EC2"
      ],
      [
        "ECS"
      ],
      [
        "EKS"
      ],
      [
        "Cloudflare"
      ],
      [
        "Vercel"
      ],
      [
        "Netlify"
      ],
      [
        "Heroku"
      ],
      [
        "Firebase"
      ],
      [
        "Supabase"
      ],
      [
        "Nginx"
      ],
      [
        "Linux"
      ],
      [
        "Unix"
      ],
      [
        "Serverless Framework"
      ],
      [
        "OpenStack"
      ],
      [
        "VMware"
      ],
      [
        "Infrastructure as Code",
        "IaC"
      ],
      [
        "Cloud Architecture"
      ],
      [
        "Site Reliability",
        "SRE"
      ],
      [
        "High Availability"
      ],
      [
        "Load Balancing"
      ]
    ],
    devops: [
      [
        "CI/CD",
        "CI",
        "continuous integration",
        "continuous delivery",
        "continuous deployment",
        "CI pipelines"
      ],
      [
        "GitHub Actions"
      ],
      [
        "GitLab CI"
      ],
      [
        "Jenkins"
      ],
      [
        "CircleCI"
      ],
      [
        "Travis CI"
      ],
      [
        "ArgoCD"
      ],
      [
        "Git"
      ],
      [
        "GitHub"
      ],
      [
        "GitLab"
      ],
      [
        "Bitbucket"
      ],
      [
        "DevOps"
      ],
      [
        "Observability"
      ],
      [
        "Prometheus"
      ],
      [
        "Grafana"
      ],
      [
        "Datadog"
      ],
      [
        "New Relic"
      ],
      [
        "Sentry"
      ],
      [
        "Splunk"
      ],
      [
        "ELK",
        "Elasticsearch",
        "Elastic Stack"
      ],
      [
        "OpenTelemetry"
      ],
      [
        "PagerDuty"
      ],
      [
        "Monitoring"
      ],
      [
        "Incident Response"
      ],
      [
        "Release Management"
      ],
      [
        "Feature Flags",
        "LaunchDarkly"
      ]
    ],
    testing: [
      [
        "Jest"
      ],
      [
        "Vitest"
      ],
      [
        "Mocha"
      ],
      [
        "Cypress"
      ],
      [
        "Playwright"
      ],
      [
        "Selenium"
      ],
      [
        "Puppeteer"
      ],
      [
        "Testing Library",
        "React Testing Library"
      ],
      [
        "JUnit"
      ],
      [
        "pytest"
      ],
      [
        "Test-Driven Development",
        "TDD"
      ],
      [
        "Behavior-Driven Development",
        "BDD"
      ],
      [
        "Unit Testing",
        "unit tests"
      ],
      [
        "Integration Testing",
        "integration tests"
      ],
      [
        "End-to-End Testing",
        "E2E",
        "end-to-end tests"
      ],
      [
        "Test Automation",
        "automated tests"
      ],
      [
        "QA",
        "Quality Assurance"
      ],
      [
        "Load Testing",
        "JMeter"
      ],
      [
        "Visual Regression"
      ]
    ],
    data: [
      [
        "PostgreSQL",
        "Postgres"
      ],
      [
        "MySQL"
      ],
      [
        "MariaDB"
      ],
      [
        "SQLite"
      ],
      [
        "MongoDB"
      ],
      [
        "Redis"
      ],
      [
        "DynamoDB"
      ],
      [
        "Cassandra"
      ],
      [
        "Neo4j"
      ],
      [
        "Snowflake"
      ],
      [
        "BigQuery"
      ],
      [
        "Redshift"
      ],
      [
        "Databricks"
      ],
      [
        "Spark",
        "Apache Spark"
      ],
      [
        "Hadoop"
      ],
      [
        "Airflow",
        "Apache Airflow"
      ],
      [
        "dbt"
      ],
      [
        "Tableau"
      ],
      [
        "Power BI"
      ],
      [
        "Looker"
      ],
      [
        "Metabase"
      ],
      [
        "Excel"
      ],
      [
        "ETL",
        "ELT",
        "data pipelines"
      ],
      [
        "Data Warehousing",
        "data warehouse"
      ],
      [
        "Data Modeling"
      ],
      [
        "Data Analysis",
        "data analytics"
      ],
      [
        "Data Visualization"
      ],
      [
        "Data Engineering"
      ],
      [
        "Data Science"
      ],
      [
        "Statistics",
        "statistical analysis"
      ],
      [
        "A/B Testing",
        "experimentation",
        "split testing"
      ],
      [
        "Pandas"
      ],
      [
        "NumPy"
      ],
      [
        "Jupyter"
      ],
      [
        "Prisma"
      ],
      [
        "TypeORM"
      ],
      [
        "Sequelize"
      ],
      [
        "Hibernate"
      ],
      [
        "ORM"
      ],
      [
        "Database Design"
      ],
      [
        "Query Optimization"
      ],
      [
        "Caching"
      ],
      [
        "Big Data"
      ]
    ],
    ai: [
      [
        "Machine Learning",
        "ML"
      ],
      [
        "Deep Learning"
      ],
      [
        "Artificial Intelligence",
        "AI"
      ],
      [
        "NLP",
        "Natural Language Processing"
      ],
      [
        "Computer Vision"
      ],
      [
        "LLM",
        "large language models",
        "LLMs"
      ],
      [
        "Generative AI",
        "GenAI"
      ],
      [
        "Prompt Engineering"
      ],
      [
        "RAG",
        "Retrieval-Augmented Generation"
      ],
      [
        "TensorFlow"
      ],
      [
        "PyTorch"
      ],
      [
        "scikit-learn",
        "sklearn"
      ],
      [
        "Hugging Face"
      ],
      [
        "LangChain"
      ],
      [
        "OpenAI API"
      ],
      [
        "MLOps"
      ],
      [
        "Vector Databases",
        "pgvector",
        "Pinecone"
      ],
      [
        "Recommendation Systems"
      ]
    ],
    security: [
      [
        "Security"
      ],
      [
        "Application Security",
        "AppSec"
      ],
      [
        "OWASP"
      ],
      [
        "Penetration Testing",
        "pentesting"
      ],
      [
        "Encryption"
      ],
      [
        "Zero Trust"
      ],
      [
        "SOC 2",
        "SOC2"
      ],
      [
        "GDPR"
      ],
      [
        "HIPAA"
      ],
      [
        "PCI DSS",
        "PCI",
        "PCI-compliant"
      ],
      [
        "ISO 27001"
      ],
      [
        "IAM"
      ],
      [
        "Compliance"
      ],
      [
        "Threat Modeling"
      ],
      [
        "Vulnerability Management"
      ],
      [
        "Cryptography"
      ]
    ],
    architecture: [
      [
        "System Design"
      ],
      [
        "Distributed Systems"
      ],
      [
        "Scalability",
        "scalable"
      ],
      [
        "Domain-Driven Design",
        "DDD"
      ],
      [
        "Clean Architecture"
      ],
      [
        "Design Patterns"
      ],
      [
        "Monorepo",
        "monorepos"
      ],
      [
        "Technical Architecture",
        "architecture"
      ],
      [
        "API Gateway"
      ],
      [
        "CQRS"
      ],
      [
        "Event Sourcing"
      ],
      [
        "Performance Tuning"
      ],
      [
        "Technical Debt"
      ],
      [
        "Refactoring"
      ],
      [
        "Code Review",
        "code reviews"
      ],
      [
        "Legacy Migration",
        "migration"
      ],
      [
        "Open Source",
        "open-source"
      ],
      [
        "Embedded Systems"
      ],
      [
        "IoT"
      ],
      [
        "Blockchain"
      ],
      [
        "Real-Time Systems"
      ],
      [
        "Concurrency",
        "multithreading"
      ],
      [
        "Algorithms",
        "data structures"
      ],
      [
        "Object-Oriented Programming",
        "OOP"
      ],
      [
        "Functional Programming"
      ]
    ],
    product: [
      [
        "Product Management",
        "product manager"
      ],
      [
        "Roadmapping",
        "roadmap"
      ],
      [
        "Product Strategy"
      ],
      [
        "Product Discovery"
      ],
      [
        "User Research",
        "customer research"
      ],
      [
        "User Stories"
      ],
      [
        "Requirements Gathering"
      ],
      [
        "PRD",
        "product requirements"
      ],
      [
        "OKRs"
      ],
      [
        "KPIs",
        "metrics"
      ],
      [
        "Go-to-Market",
        "GTM"
      ],
      [
        "Market Analysis"
      ],
      [
        "Competitive Analysis"
      ],
      [
        "Prioritization",
        "backlog prioritization"
      ],
      [
        "Backlog Grooming",
        "backlog refinement"
      ],
      [
        "Customer Success"
      ],
      [
        "Stakeholder Management",
        "stakeholders"
      ],
      [
        "Pricing"
      ],
      [
        "Growth",
        "growth marketing"
      ],
      [
        "Analytics"
      ],
      [
        "Mixpanel"
      ],
      [
        "Amplitude"
      ],
      [
        "Google Analytics",
        "GA4"
      ],
      [
        "Product Analytics"
      ],
      [
        "Customer Feedback"
      ],
      [
        "Business Analysis"
      ],
      [
        "Process Improvement"
      ]
    ],
    project: [
      [
        "Agile"
      ],
      [
        "Scrum"
      ],
      [
        "Kanban"
      ],
      [
        "Lean"
      ],
      [
        "Waterfall"
      ],
      [
        "Project Management"
      ],
      [
        "Program Management"
      ],
      [
        "Jira"
      ],
      [
        "Confluence"
      ],
      [
        "Asana"
      ],
      [
        "Trello"
      ],
      [
        "Linear"
      ],
      [
        "Notion"
      ],
      [
        "PMP"
      ],
      [
        "Sprint Planning"
      ],
      [
        "Risk Management"
      ],
      [
        "Budgeting",
        "budget management"
      ],
      [
        "Resource Planning"
      ],
      [
        "Cross-Functional",
        "cross-functional teams"
      ],
      [
        "Release Planning"
      ],
      [
        "SAFe"
      ]
    ],
    design: [
      [
        "UX",
        "user experience"
      ],
      [
        "UI",
        "user interface"
      ],
      [
        "UX Design"
      ],
      [
        "UI Design"
      ],
      [
        "Figma"
      ],
      [
        "Sketch"
      ],
      [
        "Adobe XD"
      ],
      [
        "Photoshop"
      ],
      [
        "Illustrator"
      ],
      [
        "InVision"
      ],
      [
        "Wireframing",
        "wireframes"
      ],
      [
        "Prototyping",
        "prototypes"
      ],
      [
        "Usability Testing",
        "usability"
      ],
      [
        "Design Thinking"
      ],
      [
        "Interaction Design"
      ],
      [
        "Visual Design"
      ],
      [
        "Information Architecture"
      ],
      [
        "Typography"
      ],
      [
        "Branding",
        "brand identity"
      ],
      [
        "Motion Design"
      ],
      [
        "Design Tokens"
      ],
      [
        "User Flows"
      ],
      [
        "Persona",
        "personas"
      ],
      [
        "Responsive Web Design"
      ]
    ],
    marketing: [
      [
        "SEO",
        "search engine optimization"
      ],
      [
        "SEM"
      ],
      [
        "Content Marketing"
      ],
      [
        "Content Strategy"
      ],
      [
        "Copywriting"
      ],
      [
        "Email Marketing"
      ],
      [
        "Social Media"
      ],
      [
        "Google Ads",
        "AdWords"
      ],
      [
        "Marketing Automation"
      ],
      [
        "HubSpot"
      ],
      [
        "Salesforce"
      ],
      [
        "CRM"
      ],
      [
        "Lead Generation"
      ],
      [
        "Brand Strategy"
      ],
      [
        "Public Relations",
        "PR"
      ],
      [
        "Technical Writing",
        "documentation"
      ],
      [
        "Editing",
        "proofreading"
      ],
      [
        "Sales"
      ],
      [
        "Account Management"
      ],
      [
        "Customer Support"
      ],
      [
        "Negotiation"
      ]
    ],
    soft: [
      [
        "Leadership",
        "lead teams",
        "team lead",
        "technical lead",
        "tech lead"
      ],
      [
        "Mentoring",
        "mentor",
        "mentorship",
        "coaching"
      ],
      [
        "Communication",
        "written communication",
        "verbal communication"
      ],
      [
        "Collaboration",
        "teamwork",
        "collaborate"
      ],
      [
        "Problem Solving",
        "problem-solving"
      ],
      [
        "Critical Thinking"
      ],
      [
        "Time Management"
      ],
      [
        "Adaptability"
      ],
      [
        "Ownership",
        "self-starter",
        "autonomy"
      ],
      [
        "Presentation Skills",
        "public speaking",
        "presentations"
      ],
      [
        "Conflict Resolution"
      ],
      [
        "Decision Making"
      ],
      [
        "Strategic Thinking"
      ],
      [
        "Attention to Detail"
      ],
      [
        "Creativity"
      ],
      [
        "Customer Focus"
      ],
      [
        "Facilitation"
      ],
      [
        "Hiring",
        "recruiting",
        "interviewing"
      ],
      [
        "Team Building"
      ],
      [
        "Remote Work",
        "distributed teams"
      ]
    ],
    finance_ops: [
      [
        "Financial Modeling"
      ],
      [
        "Forecasting"
      ],
      [
        "Accounting"
      ],
      [
        "QuickBooks"
      ],
      [
        "SAP"
      ],
      [
        "Oracle"
      ],
      [
        "ERP"
      ],
      [
        "Supply Chain"
      ],
      [
        "Logistics"
      ],
      [
        "Procurement"
      ],
      [
        "Operations"
      ],
      [
        "Six Sigma"
      ],
      [
        "Process Automation"
      ],
      [
        "Zapier"
      ],
      [
        "RPA"
      ],
      [
        "Payments",
        "payment processing"
      ],
      [
        "Stripe"
      ],
      [
        "PayPal"
      ],
      [
        "Billing"
      ],
      [
        "Fintech"
      ],
      [
        "Healthcare IT"
      ],
      [
        "E-commerce",
        "ecommerce"
      ],
      [
        "Shopify"
      ],
      [
        "WordPress"
      ],
      [
        "Webflow"
      ],
      [
        "Contentful",
        "headless CMS"
      ],
      [
        "Salesforce Apex"
      ]
    ]
  }
};

// src/lib/terms.ts
var caseSensitive = new Set(skills_dictionary_default.caseSensitive);
var escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
function matcherFor(term, name) {
  const exact = caseSensitive.has(name);
  const plural = !exact && /[A-Za-z]$/.test(name) ? "s?" : "";
  const pattern = `(?<![A-Za-z0-9])${escapeRegex(name)}${plural}(?![A-Za-z0-9+#])`;
  return { term, regex: new RegExp(pattern, exact ? "g" : "gi") };
}
var MATCHERS = Object.values(skills_dictionary_default.categories).flat().flatMap(([term, ...aliases]) => [term, ...aliases].map((name) => matcherFor(term, name)));
function findTermSpans(text) {
  const hits = MATCHERS.flatMap(
    ({ term, regex }) => [...text.matchAll(regex)].map((m) => ({ term, start: m.index, end: m.index + m[0].length }))
  );
  hits.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const kept = [];
  for (const hit of hits) {
    if (!kept.some((k) => hit.start < k.end && k.start < hit.end)) kept.push(hit);
  }
  return kept.sort((a, b) => a.start - b.start);
}
function findTerms(text) {
  return [...new Set(findTermSpans(text).map((s) => s.term))];
}

// src/lib/jd.ts
var REQUIREMENT_HEADING = /requirement|qualification|responsibilit|what you|you will|nice to have|preferred|skills|looking for/i;
var BULLET = /^\s*[-*•]\s+(.*)$/;
var HEADING = /^\s*#{1,6}\s+(.*)$/;
var PHRASE = /[A-Z][A-Za-z0-9.+#'-]*(?:\s+[A-Z][A-Za-z0-9.+#'-]*)+/g;
var SENTENCE_BREAK = /(?<=[.!?])\s+/;
var MARKDOWN_NOISE = /\*\*|__|`|\[([^\]]*)\]\([^)]*\)/g;
function jdBullets(jd) {
  const bullets = [];
  let heading = "";
  for (const line of jd.split(/\r?\n/)) {
    const h = HEADING.exec(line);
    if (h) heading = h[1].trim();
    const bullet = BULLET.exec(line);
    if (bullet) bullets.push({ text: bullet[1].replace(MARKDOWN_NOISE, "$1").trim(), heading });
  }
  return bullets;
}
function requirementBullets(jd) {
  const all = jdBullets(jd);
  const under = all.filter((b) => REQUIREMENT_HEADING.test(b.heading));
  return (under.length ? under : all).map((b) => b.text);
}
function phrasesIn(bullet) {
  return bullet.split(SENTENCE_BREAK).flatMap((sentence) => {
    const rest = sentence.replace(/^\S+\s*/, "");
    return [...rest.matchAll(PHRASE)].map((m) => m[0].replace(/[.,;:]+$/, "")).filter((p) => findTerms(p).length === 0);
  });
}
function parseJd(jd) {
  const dictionaryTerms = findTerms(jd);
  const phrases = [...new Set(requirementBullets(jd).flatMap(phrasesIn))].filter((p) => !dictionaryTerms.includes(p));
  return { dictionary: dictionaryTerms, phrases };
}
function profileTexts(profile) {
  const skills = (profile.skills ?? []).flatMap((g) => g.keywords ?? []).join("\n");
  const body = [
    profile.basics.label,
    profile.basics.summary,
    ...(profile.work ?? []).flatMap((w) => [w.position, w.summary, ...w.highlights ?? []]),
    ...(profile.projects ?? []).flatMap((p) => [p.name, p.description, ...p.highlights ?? []])
  ].filter((s) => Boolean(s)).join("\n");
  return { skills, body };
}
function compareJd(jd, profile) {
  const { dictionary, phrases } = parseJd(jd);
  const texts = profileTexts(profile);
  const inSkills = new Set(findTerms(texts.skills));
  const inBody = new Set(findTerms(texts.body));
  const lowerSkills = texts.skills.toLowerCase();
  const lowerBody = texts.body.toLowerCase();
  const report = { covered: [], missingButInProfile: [], missingNotInProfile: [] };
  const place = (term, skill, body) => {
    if (skill) report.covered.push(term);
    else if (body) report.missingButInProfile.push(term);
    else report.missingNotInProfile.push(term);
  };
  for (const term of dictionary) place(term, inSkills.has(term), inBody.has(term));
  for (const phrase of phrases) place(phrase, lowerSkills.includes(phrase.toLowerCase()), lowerBody.includes(phrase.toLowerCase()));
  return report;
}

// src/lib/profile-load.ts
import { readFileSync } from "node:fs";
function loadProfile(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new Error(`cannot read profile ${path}: ${err.message}`);
  }
}

// src/jd-keywords.ts
var USAGE = "usage: jd-keywords <jd.md|jd.txt> --profile <profile.json>";
async function main(argv) {
  const { strings, positionals } = parseArgs(argv, { string: ["profile"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const profilePath = strings["profile"];
  if (!profilePath) throw new UsageError(USAGE);
  const jd = readFileSync2(positionals[0], "utf8");
  console.log(JSON.stringify(compareJd(jd, loadProfile(profilePath)), null, 2));
  return EXIT.ok;
}
if (isMain(import.meta.url)) await runMain(main);
export {
  main
};
