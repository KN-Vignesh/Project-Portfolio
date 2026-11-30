/**
 * Single Source of Truth for All User-Facing Copy & Data in "The Garage" (Vignesh K N)
 * Edit strings here without touching UI or 3D components.
 */

export type CaseStudyVisualType =
  | 'qlora'
  | 'shap'
  | 'ast'
  | 'rag'
  | 'dotnet'
  | 'azure'
  | 'lora'
  | 'bert'
  | 'cnn';

export interface CaseStudy {
  id: string;
  number: string;
  title: string;
  slug: string;
  category: string;
  problem: string;
  stack: string[];
  metric: string;
  secondaryMetrics: string[];
  year: string;
  visualType: CaseStudyVisualType;
  githubUrl: string;
  liveUrl?: string;
  body: {
    problem: string;
    approach: string;
    architecture: string;
    results: string[];
    learned: string;
    codeSnippet: string;
  };
}

export interface TimelineDot {
  id: number;
  code: string;
  year: string;
  title: string;
  caption: string;
  category: 'origin' | 'engineering' | 'ai' | 'obsession';
  x: number; // percentage 8..92
  y: number; // percentage 14..86
}

export interface BRollItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  date: string;
  lensSpec: string;
  caption: string;
  artifactType: 'polaroid' | 'watch' | 'diary' | 'sketch' | 'terminal';
  rotationDeg: number;
}

export interface JeskoChapter {
  number: string;
  index: number;
  id: string;
  title: string;
  serifAccent: string;
  subtitle: string;
  description: string;
  specHighlight: string;
  specValue: string;
  interactionHint: string;
}

export interface PreloaderFrame {
  id: string;
  code: string;
  label: string;
  sublabel: string;
  motif: 'carbon' | 'caliper' | 'lamplight' | 'telemetry' | 'tachometer' | 'jesko-ghost';
}

export const SITE_CONTENT = {
  meta: {
    title: 'The Garage — Vignesh K N | AI Engineer & Systems Architect',
    monogram: 'VKN',
    ownerName: 'VIGNESH K N',
    heroHeadline: 'VIGNESH K N / AI ENGINEER. CAR OBSESSED.',
    heroHeadlineParts: {
      name: 'VIGNESH K N',
      slash: '/',
      role: 'AI ENGINEER.',
      serifEmphasis: 'CAR OBSESSED.',
    },
    subHeadline:
      '4+ years architecting deterministic AI systems, QLoRA fine-tuned LLMs, enterprise .NET 8 backends, and Azure serverless pipelines.',
    location: 'Bengaluru, India',
    availability: 'OPEN FOR PRINCIPAL AI / SYSTEMS ARCHITECTURE ROLES',
  },

  preloader: {
    headline: 'NEED MONEY FOR MY GHOST',
    headlineSerifWord: 'GHOST',
    sublabel: 'PRIVATE NOCTURNAL GARAGE // KOENIGSEGG JESKO ATTACK SPECULATION',
    counterPrefix: 'CALIBRATING TELEMETRY',
    enterSoundOn: 'Tap to enter (sound on)',
    enterMuted: 'Enter muted',
    audioHint: 'First tap unlocks Web Audio engine & spatial garage acoustics',
    frames: [
      {
        id: 'frame-01',
        code: 'FRM // 01',
        label: 'EXPOSED CARBON WEAVE',
        sublabel: 'MONOCOQUE CHASSIS RIGIDITY 65,000 NM/DEG',
        motif: 'carbon',
      },
      {
        id: 'frame-02',
        code: 'FRM // 02',
        label: '4-BIT NORMALFLOAT QUANTIZATION',
        sublabel: 'DETERMINISTIC SYSTEMS PAY FOR MECHANICAL ART',
        motif: 'telemetry',
      },
      {
        id: 'frame-03',
        code: 'FRM // 03',
        label: 'CERAMIC CALIPER & BRASS TOLERANCE',
        sublabel: '410MM CARBON-CERAMIC SIX-PISTON FRONT ARCHITECTURE',
        motif: 'caliper',
      },
      {
        id: 'frame-04',
        code: 'FRM // 04',
        label: '2:14 AM BY LAMPLIGHT',
        sublabel: 'WALNUT WORKSTATION // .NET 8 & PY-TORCH KERNELS',
        motif: 'lamplight',
      },
      {
        id: 'frame-05',
        code: 'FRM // 05',
        label: '8,500 RPM FLAT-PLANE CRANK',
        sublabel: 'ZERO FLYWHEEL // 0.2 SECOND REV RESPONSE',
        motif: 'tachometer',
      },
      {
        id: 'frame-06',
        code: 'FRM // 06',
        label: 'THE GHOST // KOENIGSEGG JESKO ATTACK',
        sublabel: '1,600 HP TWIN-TURBO V8 // 1,400 KG DOWNFORCE',
        motif: 'jesko-ghost',
      },
    ] as PreloaderFrame[],
  },

  ui: {
    skipToResume: 'Skip to resume',
    backToGarage: 'Back to Garage',
    soundOn: 'SOUND ON',
    soundOff: 'SOUND OFF',
    menuButton: 'MENU',
    closeButton: 'CLOSE',
    gyroEnable: 'GYRO LOOK',
    gyroActive: 'GYRO ON',
    dragHintDesktop: 'DRAG TO LOOK AROUND · CLICK GOLD MARKERS OR PRESS 1–5',
    dragHintMobile: 'SWIPE TO LOOK AROUND · TAP GOLD MARKERS BELOW',
    qualityLabel: 'QUALITY',
    qualityModes: {
      high: 'HIGH',
      balanced: 'BALANCED',
      lite: 'LITE',
    },
    menuItems: [
      { id: 'garage-lights-on', number: '01', label: 'Home (Garage)', subtitle: 'First-person nocturnal garage' },
      { id: 'workstation', number: '02', label: 'Work', subtitle: '9 production AI & .NET 8 case studies' },
      { id: 'notebook', number: '03', label: 'Notebook', subtitle: '16-dot life timeline & philosophy' },
      { id: 'b-roll', number: '04', label: 'B-roll', subtitle: 'Polaroids, chronograph & field diary' },
      { id: 'jesko-reveal', number: '05', label: 'Jesko', subtitle: 'The Ghost — 8-chapter hypercar film' },
      { id: 'resume-overlay', number: '06', label: 'Resume', subtitle: 'Direct dossier & PDF download' },
    ],
    hotspots: {
      work: {
        id: 'workstation',
        code: 'STA // 01',
        label: 'WORK',
        sublabel: 'Workstation Monitor · 9 Case Studies',
      },
      notebook: {
        id: 'notebook',
        code: 'STA // 02',
        label: 'NOTEBOOK',
        sublabel: 'Leather Notebook · 16-Dot Timeline',
      },
      lights: {
        id: 'lights',
        code: 'STA // 03',
        label: 'LIGHTS',
        sublabel: 'Brass Toggle & UV Blacklight Rig',
      },
      key: {
        id: 'key-transition',
        code: 'STA // 04',
        label: 'KEY',
        sublabel: 'Jesko Key Fob · Turn 180° to The Ghost',
      },
      broll: {
        id: 'b-roll',
        code: 'STA // 05',
        label: 'B-ROLL',
        sublabel: 'Pinned Polaroids, Watch & Diary Wall',
      },
    },
    lightingStatus: {
      on: 'LAMPLIGHT // WARM TUNGSTEN',
      off: 'NOCTURNAL // LIGHTS OUT',
      uv: 'UV BLACKLIGHT // MIRROR INSCRIPTIONS ACTIVE',
      cycleAction: 'TOGGLE LIGHTS / UV',
    },
    phasePreviewBanner: {
      badge: 'PHASE 1 ARCHITECTURAL SHELL READY',
      note: 'Station camera anchor, state machine & content bindings verified. Interactive deep-dive workbench unlocks in the corresponding phase.',
    },
  },

  uvMirror: {
    header: 'UV FLUORESCENT MIRROR INSCRIPTION // 365NM WAVELENGTH',
    primaryQuote: 'DETERMINISTIC SYSTEMS BUY MECHANICAL ART.',
    annotations: [
      '5.0L TWIN-TURBO V8 // FLAT-PLANE CRANK // 1,600 HP ON E85',
      'LST 9-SPEED MULTI-CLUTCH // UPOD INSTANT GEAR SELECTION',
      'QLORA 4-BIT NF4 + AST GATES = ZERO HALLUCINATION PRODUCTION',
      'THE GHOST SLEEPS BEHIND YOU — TAP THE KEY FOB TO TURN 180°',
    ],
    secretCode: 'GHOST-SPEC-1600-ANGELHOLM',
    secretLinkLabel: 'OPEN JESKO TELEMETRY MANIFEST',
  },

  caseStudies: [
    {
      id: 'qlora-llm',
      number: '01',
      title: 'QLoRA 4-Bit Quantized Fine-Tuning Pipeline',
      slug: 'qlora-4bit-llm',
      category: 'GENERATIVE AI & PEFT',
      problem:
        'Full 16-bit fine-tuning of 7B–13B foundation LLMs exceeds 28GB VRAM, causing immediate CUDA OOM failures on single-GPU enterprise nodes.',
      stack: ['Python', 'PyTorch', 'BitsAndBytes', 'NF4 Quantization', 'Hugging Face PEFT', 'TRL'],
      metric: '-73% VRAM (3.8 GB)',
      secondaryMetrics: ['99.4% FP16 Retention', '18.4M Trainable Params', 'Zero CUDA OOM'],
      year: '2025',
      visualType: 'qlora',
      githubUrl: 'https://github.com/KN-Vignesh/Projects/tree/main/Ai-Cookbook/QLoraFine-Tuning',
      body: {
        problem:
          'Even with standard LoRA, loading a 7B model in FP16 consumes 14.2 GB VRAM for base weights alone, leaving insufficient headroom for optimizer states and long-sequence activations on 16GB GPUs.',
        approach:
          'Implemented 4-bit NormalFloat (NF4) information-theoretically optimal quantization paired with Double Quantization (compressing quantization constants) and Paged AdamW optimizers.',
        architecture:
          'Frozen 4-bit NF4 Base Tensor Blocks -> Double Quantization Constants (-0.37 bits/param) -> On-the-fly BF16 Dequantizer -> 16-bit LoRA Adapters (r=16, alpha=32) -> Paged AdamW CPU Spillover.',
        results: [
          'Slashed base model VRAM footprint from 14.2 GB down to 3.8 GB (-73% reduction)',
          'Retained 99.4% of full 16-bit precision coding benchmark accuracy',
          'Sustained 2048-token instruction fine-tuning with zero CUDA Out-Of-Memory spikes',
        ],
        learned:
          'NormalFloat4 preserves transformer weight bell-curve fidelity far better than uniform INT4 grids, while paged optimizers eliminate transient gradient spike crashes.',
        codeSnippet: `bnb_config = BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_use_double_quant=True,
    bnb_4bit_compute_dtype=torch.bfloat16
)`,
      },
    },
    {
      id: 'shap-explainability',
      number: '02',
      title: 'Intelligent Customer Churn & SHAP Explainability',
      slug: 'customer-churn-shap',
      category: 'ML MICROSERVICES & XAI',
      problem:
        'Subscription turnover costs millions annually, while unvalidated telemetry payloads and black-box risk scores erode retention team trust.',
      stack: ['FastAPI', 'XGBoost', 'SHAP', 'Pydantic v2', 'Scikit-learn', 'Docker'],
      metric: '0.884 ROC-AUC / 12ms',
      secondaryMetrics: ['81.2% F1-Score', 'HTTP 422 Schema Gate', '<180MB Container'],
      year: '2025',
      visualType: 'shap',
      githubUrl: 'https://github.com/KN-Vignesh/intelligent-customer-churn-prediction',
      body: {
        problem:
          'Raw customer telemetry arrives asynchronously without schema guarantees, and retention operators refuse to act on opaque probability outputs without per-feature attribution.',
        approach:
          'Engineered an async FastAPI microservice with strict Pydantic v2 boundary contracts, cost-weighted XGBoost (scale_pos_weight=2.7), and TreeSHAP local feature attributions.',
        architecture:
          'Telemetry Payload -> FastAPI Pydantic v2 Boundary -> RobustScaler & One-Hot Pipeline -> Calibrated XGBoost Inference + TreeSHAP Attribution -> Retention Webhook.',
        results: [
          '0.884 ROC-AUC and 0.812 F1-Score across 5 stratified cross-validation folds',
          'P95 inference and SHAP attribution latency under 12ms',
          'Replaced synthetic SMOTE artifacts with class-weighted loss for realistic domain calibration',
        ],
        learned:
          'Enforcing Pydantic schema validation at the HTTP gateway (1ms fail-fast) is just as critical to production reliability as model ROC-AUC.',
        codeSnippet: `@app.post("/api/v1/predict", response_model=ChurnResponse)
async def predict_churn(payload: CustomerPayload):
    features = preprocess(payload)
    prob = float(xgb_model.predict_proba(features)[0][1])
    shap_values = explainer.shap_values(features)
    return build_explained_verdict(payload.customer_id, prob, shap_values)`,
      },
    },
    {
      id: 'ast-pr-gate',
      number: '03',
      title: 'VERO — Deterministic AST Pull Request Gate',
      slug: 'vero-ast-pr-gate',
      category: 'DETERMINISTIC AI & SECURITY',
      problem:
        'Pure LLM code reviewers hallucinate findings, drift across identical runs, and take 4–10 seconds per diff, making them unsafe for hard CI/CD merge gates.',
      stack: ['TypeScript', 'SonarQube AST Rules', 'TypeSafe Jev', 'React 19', 'Express'],
      metric: '<35ms / 0% Hallucination',
      secondaryMetrics: ['100% Repeatability', 'Grade A Quality Gate', 'Rules S2068 / S3649'],
      year: '2025',
      visualType: 'ast',
      githubUrl: 'https://github.com/KN-Vignesh/VERO',
      liveUrl: 'https://vero-silk-delta.vercel.app/',
      body: {
        problem:
          'Standard static linters miss PR context, whereas conversational LLM bots suffer from prompt injection, non-deterministic verdicts, and missed OWASP blocker sinks.',
        approach:
          'Decoupled probabilistic risk estimation from deterministic AST rule execution ("Jev judges. Code decides."). Critical security rules always override probabilistic approvals.',
        architecture:
          'GitHub Unified Diff -> DiffChunk AST Parser -> SonarQube Static Pillar (S2068, S3649, S3776) + TypeSafe Jev System 1 -> Deterministic Precedence Gate -> Audit Dossier.',
        results: [
          'Sub-35ms end-to-end PR evaluation latency with 0.0% hallucination rate',
          '100% block reliability on SQL injection (S3649) and hardcoded credential (S2068) diffs',
          'Verified SonarCloud Grade A Quality Gate (0 bugs, 0 vulnerabilities)',
        ],
        learned:
          'Deterministic AST state machines must hold final veto power over probabilistic models in security-critical CI/CD pipelines.',
        codeSnippet: `if (sonarIssues.some(i => i.severity === 'BLOCKER')) {
  return { verdict: 'SECURITY_REVIEW_REQUIRED', override: 'DETERMINISTIC_AST_VETO' };
}`,
      },
    },
    {
      id: 'enterprise-rag',
      number: '04',
      title: 'Hybrid Vector RAG & Cosmos DB Knowledge Engine',
      slug: 'hybrid-vector-rag-cosmos',
      category: 'RETRIEVAL & AGENTIC SYSTEMS',
      problem:
        'Enterprise knowledge bases return ungrounded answers when relying solely on dense embeddings that miss exact technical identifiers and SKU codes.',
      stack: ['Azure OpenAI', 'Azure Cosmos DB', 'Python', 'LangGraph', 'Hybrid Search', 'FastAPI'],
      metric: 'Sub-80ms Retrieval',
      secondaryMetrics: ['96.2% Citation Faithfulness', 'Reciprocal Rank Fusion', 'Zero Ungrounded Claims'],
      year: '2024',
      visualType: 'rag',
      githubUrl: 'https://github.com/KN-Vignesh/Projects',
      body: {
        problem:
          'Pure cosine similarity search fails on exact error codes and compliance clauses, while naive chunking splits architectural tables mid-context.',
        approach:
          'Architected a hybrid retrieval pipeline uniting Azure Cosmos DB vector indexing with BM25 lexical search, fused via Reciprocal Rank Fusion (RRF) and strict citation verification.',
        architecture:
          'Document Ingestion -> Structure-Aware Semantic Chunker -> Cosmos DB Vector + BM25 Index -> RRF Reranker -> Grounded Synthesis with Mandatory Source Spans.',
        results: [
          'Sub-80ms P95 hybrid vector + keyword retrieval latency on Azure Cosmos DB',
          'Improved technical query recall by +31% compared to dense-only embeddings',
          'Enforced deterministic citation validation rejecting unreferenced synthesis claims',
        ],
        learned:
          'Retrieval quality governs generation quality—semantic chunk boundaries and hybrid lexical-vector fusion matter more than swapping larger LLMs.',
        codeSnippet: `fused_hits = reciprocal_rank_fusion(
    vector_results=cosmos_vector_query(embedding, top_k=15),
    lexical_results=bm25_keyword_query(query_tokens, top_k=15),
    k=60
)`,
      },
    },
    {
      id: 'dotnet-enterprise',
      number: '05',
      title: 'Enterprise .NET 8 & Privileged Access Architecture',
      slug: 'dotnet-8-enterprise-backend',
      category: 'ENTERPRISE BACKEND & SECURITY',
      problem:
        'Legacy monolithic services struggled under concurrent enterprise workflows and manual privileged access provisioning across 6,000+ users.',
      stack: ['.NET Core 8', 'C#', 'Angular 18', 'SQL Server', 'REST APIs', 'CyberArk / PAM'],
      metric: '6,000+ Active Users',
      secondaryMetrics: ['-45% API P95 Latency', 'Zero-Trust RBAC', '99.98% Availability'],
      year: '2024',
      visualType: 'dotnet',
      githubUrl: 'https://github.com/KN-Vignesh',
      body: {
        problem:
          'High-contention synchronous database queries and fragmented role validation created bottlenecks across enterprise workflow modules and privileged credential rotations.',
        approach:
          'Architected clean-architecture .NET 8 Web API microservices with async EF Core query splitting, compiled queries, Angular 18 reactive state fronts, and automated PAM governance.',
        architecture:
          'Angular 18 Client -> .NET 8 Minimal API Gateway -> JWT + Zero-Trust RBAC Middleware -> Async CQRS Command/Query Handlers -> Indexed SQL Server & Audit Ledger.',
        results: [
          'Scaled privileged access and enterprise workflow modules across 6,000+ corporate users',
          'Reduced P95 REST API response times by 45% via async I/O and query index optimization',
          'Integrated deterministic RLHF and agentic tool contracts into enterprise .NET services at ACL Digital',
        ],
        learned:
          'Strict domain boundaries, async cancellation token propagation, and immutable audit trails turn complex enterprise backends into predictable engines.',
        codeSnippet: `app.MapPost("/api/v1/workflows/execute", async (
    WorkflowCommand cmd,
    IWorkflowDispatcher dispatcher,
    CancellationToken ct) => await dispatcher.ExecuteAsync(cmd, ct))
   .RequireAuthorization("ZeroTrustPolicy");`,
      },
    },
    {
      id: 'azure-serverless',
      number: '06',
      title: 'Event-Driven Azure Serverless Telemetry Pipeline',
      slug: 'azure-serverless-pipeline',
      category: 'CLOUD INFRASTRUCTURE & PIPELINES',
      problem:
        'Bursting enterprise webhook and telemetry streams overwhelmed synchronous polling workers, causing dropped events and retry storms.',
      stack: ['Azure Functions', 'Azure Service Bus', 'Event Grid', 'Cosmos DB', '.NET 8 Isolated', 'Bicep'],
      metric: '4.2x Burst Throughput',
      secondaryMetrics: ['99.95% SLA Uptime', 'Dead-Letter Replay', 'Idempotent Consumers'],
      year: '2024',
      visualType: 'azure',
      githubUrl: 'https://github.com/KN-Vignesh',
      body: {
        problem:
          'Spiky ingestion workloads led to thread-pool starvation and duplicate record mutations when downstream third-party APIs experienced transient throttling.',
        approach:
          'Designed an event-driven serverless topology using .NET 8 isolated Azure Functions, Service Bus topic partitioning, idempotency keys, and exponential circuit breakers.',
        architecture:
          'Ingress Webhooks -> Azure API Management -> Service Bus Partitioned Topics -> Isolated .NET 8 Function Workers -> Cosmos DB Change Feed -> Analytics Sink.',
        results: [
          'Achieved 4.2x peak burst throughput while cutting idle compute cost by 62%',
          'Zero lost events via automated dead-letter queue (DLQ) inspection and replay workflows',
          'Guaranteed exactly-once state mutation semantics using distributed Cosmos DB etags',
        ],
        learned:
          'Serverless scale is only safe when paired with strict idempotency keys, bounded concurrency per partition, and dead-letter observability.',
        codeSnippet: `[Function("IngestTelemetryEvent")]
public async Task Run(
    [ServiceBusTrigger("telemetry-topic", "worker-sub")] ServiceBusReceivedMessage msg,
    ServiceBusMessageActions actions,
    CancellationToken ct)
{
    await _processor.ProcessIdempotentAsync(msg.MessageId, msg.Body, ct);
    await actions.CompleteMessageAsync(msg, ct);
}`,
      },
    },
    {
      id: 'qwen-lora',
      number: '07',
      title: 'Qwen 2.5 Low-Rank Adaptation (PEFT Workbench)',
      slug: 'qwen-lora-adaptation',
      category: 'GENERATIVE AI & PEFT',
      problem:
        'Adapting 7.2B code models to strict domain accounting and engineering invariants via full fine-tuning produces 14GB+ checkpoints per task.',
      stack: ['Python', 'PyTorch', 'Qwen-2.5-7B', 'Hugging Face PEFT', 'LoRA', 'Safetensors'],
      metric: '0.25% Trainable Params',
      secondaryMetrics: ['24MB Adapter Checkpoint', '+28% Task Accuracy', 'Zero Inference Latency'],
      year: '2025',
      visualType: 'lora',
      githubUrl: 'https://github.com/KN-Vignesh/Projects/tree/main/Ai-Cookbook/LoraFine-tuning',
      body: {
        problem:
          'Prompt engineering alone drifted on complex domain invariants, while deploying separate multi-gigabyte models per micro-task was operationally prohibitive.',
        approach:
          'Froze all 7.2B base weights and injected rank-decomposed matrices A and B (r=8, alpha=16) selectively into attention query and value projections (q_proj, v_proj).',
        architecture:
          'Prompt Tokenizer -> Frozen Qwen 7.2B Backbone (W0) -> Parallel LoRA Attention Adapters (ΔW = (alpha/r) * B * A) -> Merged Zero-Overhead Weights.',
        results: [
          'Reduced trainable parameters by 99.75% (only 18.4M trainable out of 7.24B)',
          'Serialized plug-and-play domain adapters into compact 24MB checkpoints',
          'Merged adapter weights post-training via merge_and_unload() for zero serving latency overhead',
        ],
        learned:
          'Constraining LoRA rank to r=8–16 with cosine warmup prevents catastrophic forgetting of general reasoning while locking in domain syntax.',
        codeSnippet: `lora_config = LoraConfig(
    task_type=TaskType.CAUSAL_LM,
    r=8, lora_alpha=16, lora_dropout=0.05,
    target_modules=["q_proj", "v_proj"], bias="none"
)`,
      },
    },
    {
      id: 'bert-nlp',
      number: '08',
      title: 'BERT Bidirectional Incident Sequence Classifier',
      slug: 'bert-incident-classifier',
      category: 'MODEL ENGINEERING & NLP',
      problem:
        'TF-IDF and shallow n-gram classifiers misclassify complex incident tickets whenever negation or compound technical stack traces appear.',
      stack: ['PyTorch', 'Hugging Face Transformers', 'BERT', 'WordPiece', 'Scikit-learn'],
      metric: '92.4% Accuracy / 0.912 F1',
      secondaryMetrics: ['0.941 ROC-AUC', '16ms Inference', '+18.4% vs TF-IDF'],
      year: '2024',
      visualType: 'bert',
      githubUrl: 'https://github.com/KN-Vignesh/Projects/tree/main/Ai-Cookbook/BERT_MODEL',
      body: {
        problem:
          'Static word vectors ignore bidirectional context and fail with Out-Of-Vocabulary errors on compound identifiers like OutOfMemoryError or NullReferenceException.',
        approach:
          'Fine-tuned a 12-layer bidirectional BERT encoder with WordPiece subword tokenization, discriminative layer-wise learning rates (2e-5), and [CLS] representation pooling.',
        architecture:
          'Incident Text -> WordPiece Subword Tokenizer -> 12 Bidirectional Self-Attention Layers -> [CLS] Pooler Output -> Dropout (0.3) -> Linear Classifier.',
        results: [
          '92.4% test accuracy and 0.912 Macro F1 across multi-class technical incident categories',
          '+18.4% F1 improvement over TF-IDF baseline on negation-heavy edge cases',
          '16ms single-sample GPU inference latency ready for synchronous ticket triage',
        ],
        learned:
          'Discriminative learning rates across transformer layers preserve lower-layer syntactic features while calibrating the top classification head.',
        codeSnippet: `outputs = self.bert(input_ids=input_ids, attention_mask=attention_mask)
logits = self.classifier(self.dropout(outputs.pooler_output))`,
      },
    },
    {
      id: 'cnn-vision',
      number: '09',
      title: 'Spatial Convolutional Feature Extractor & 3D Volume Stack',
      slug: 'cnn-spatial-extractor',
      category: 'COMPUTER VISION & DEEP LEARNING',
      problem:
        'Fully connected MLPs flatten 2D image topology into 1D vectors, exploding parameter counts above 1.1M while failing on small spatial translations.',
      stack: ['PyTorch', 'Torchvision', 'CUDA', 'BatchNorm2d', 'Spatial MaxPool'],
      metric: '98.6% Accuracy / 34.8K Params',
      secondaryMetrics: ['-97% Parameter Reduction', '3.4ms Latency', 'Translation Invariant'],
      year: '2024',
      visualType: 'cnn',
      githubUrl: 'https://github.com/KN-Vignesh/Projects/tree/main/Ai-Cookbook/CNN-Fundamentals',
      body: {
        problem:
          'Dense networks memorize absolute pixel coordinates rather than hierarchical edge-to-texture spatial geometry, degrading under 3-pixel shifts.',
        approach:
          'Designed a compact 2-stage Convolutional Neural Network using 3x3 kernels, BatchNorm2d internal covariate stabilization, 2x2 MaxPool subsampling, and forward activation hooks.',
        architecture:
          '28x28 Input Volume -> Conv1 (16x3x3 + BatchNorm + MaxPool) -> Conv2 (32x3x3 + BatchNorm + MaxPool) -> Dense 128 -> Softmax 10-Class Output.',
        results: [
          '98.6% test set accuracy using only 34,826 parameters (-97% vs 1.2M MLP baseline)',
          '3.4ms inference latency with full translation invariance across shifted inputs',
          'Real-time 3D receptive field and activation volume inspection across conv stages',
        ],
        learned:
          'Weight sharing and local receptive fields encode strong spatial priors that outperform brute-force parameter scaling.',
        codeSnippet: `self.stage1 = nn.Sequential(
    nn.Conv2d(1, 16, kernel_size=3, padding=1),
    nn.BatchNorm2d(16), nn.ReLU(), nn.MaxPool2d(2)
)`,
      },
    },
  ] as CaseStudy[],

  timelineDots: [
    {
      id: 1,
      code: 'DOT // 01',
      year: '2015',
      title: 'First Disassembled Engine & First C Compiler',
      caption: 'Realized mechanical linkages and software state machines obey the exact same rule: tolerances decide everything.',
      category: 'origin',
      x: 10,
      y: 74,
    },
    {
      id: 2,
      code: 'DOT // 02',
      year: '2017',
      title: 'KVG College of Engineering — Systems Foundations',
      caption: 'Immersed in data structures, operating systems, and mathematical optimization during undergraduate engineering.',
      category: 'origin',
      x: 16,
      y: 52,
    },
    {
      id: 3,
      code: 'DOT // 03',
      year: '2019',
      title: 'Graduated B.E. & First Neural Network from Scratch',
      caption: 'Wrote backpropagation in raw NumPy before touching high-level frameworks to understand every gradient step.',
      category: 'origin',
      x: 22,
      y: 32,
    },
    {
      id: 4,
      code: 'DOT // 04',
      year: '2020',
      title: 'The Koenigsegg Jesko Whitepaper Obsession',
      caption: 'Studied Christian von Koenigsegg’s 9-speed Light Speed Transmission—seven clutches, zero synchros, deterministic gear selection.',
      category: 'obsession',
      x: 28,
      y: 64,
    },
    {
      id: 5,
      code: 'DOT // 05',
      year: '2022.02',
      title: 'Joined Enmarq Technologies — Cloud & Backend Intern',
      caption: 'Shipped first production C# / .NET endpoints and learned that production logs are the only honest specification.',
      category: 'engineering',
      x: 34,
      y: 40,
    },
    {
      id: 6,
      code: 'DOT // 06',
      year: '2022.08',
      title: 'Promoted to Software Engineer at Enmarq',
      caption: 'Took ownership of enterprise REST architectures, SQL query tuning, and asynchronous serverless workers.',
      category: 'engineering',
      x: 40,
      y: 24,
    },
    {
      id: 7,
      code: 'DOT // 07',
      year: '2023.03',
      title: 'Scaled Enterprise PAM to 6,000+ Corporate Users',
      caption: 'Engineered zero-trust privileged access management workflows with strict RBAC and audit compliance.',
      category: 'engineering',
      x: 46,
      y: 58,
    },
    {
      id: 8,
      code: 'DOT // 08',
      year: '2023.09',
      title: 'Azure Serverless & Cosmos DB Vector Pipelines',
      caption: 'Built event-driven Azure Functions and hybrid vector retrieval engines with sub-80ms P95 latency.',
      category: 'ai',
      x: 52,
      y: 36,
    },
    {
      id: 9,
      code: 'DOT // 09',
      year: '2024.01',
      title: 'Microsoft Azure & OCI Generative AI Certifications',
      caption: 'Formalized cloud data (AZ-900, DP-900) and Oracle Cloud Generative AI architecture credentials.',
      category: 'ai',
      x: 58,
      y: 72,
    },
    {
      id: 10,
      code: 'DOT // 10',
      year: '2024.05',
      title: 'QLoRA 4-Bit NF4 & PEFT Research Cookbook',
      caption: 'Compressed 7B LLM fine-tuning from 14.2GB to 3.8GB VRAM using NormalFloat4 and Double Quantization.',
      category: 'ai',
      x: 64,
      y: 28,
    },
    {
      id: 11,
      code: 'DOT // 11',
      year: '2024.08',
      title: 'Joined ACL Digital — AI & Full-Stack Systems Engineer',
      caption: 'Architecting enterprise .NET Core 8, Angular 18, Agentic AI workflows, and RLHF evaluation harnesses.',
      category: 'engineering',
      x: 70,
      y: 50,
    },
    {
      id: 12,
      code: 'DOT // 12',
      year: '2024.11',
      title: 'SHAP Explainability & Contract-First ML Microservices',
      caption: 'Paired calibrated XGBoost churn models with TreeSHAP attributions and HTTP 422 Pydantic gates.',
      category: 'ai',
      x: 75,
      y: 22,
    },
    {
      id: 13,
      code: 'DOT // 13',
      year: '2025.02',
      title: 'VERO — Deterministic AST Pull Request Gate',
      caption: 'Proved that deterministic AST security rules + TypeSafe Jev beat conversational LLMs with <35ms latency and 0% hallucination.',
      category: 'ai',
      x: 80,
      y: 66,
    },
    {
      id: 14,
      code: 'DOT // 14',
      year: '2025.06',
      title: 'Multi-Agent DAG Topologies (CrewAI & LangGraph)',
      caption: 'Built self-correcting Planner-Executor-Critic agent graphs governed by typed JSON tool contracts.',
      category: 'ai',
      x: 85,
      y: 42,
    },
    {
      id: 15,
      code: 'DOT // 15',
      year: '2025.10',
      title: '2:00 AM Lamplight — Designing "The Garage"',
      caption: 'Fused nocturnal old-money craftsmanship with interactive 3D ML workbenches and hypercar telemetry.',
      category: 'obsession',
      x: 90,
      y: 74,
    },
    {
      id: 16,
      code: 'DOT // 16',
      year: 'NEXT',
      title: 'The Ghost Specification — Building at the Edge',
      caption: 'Continuing to build deterministic, high-throughput AI architectures worthy of the Koenigsegg Jesko Attack.',
      category: 'obsession',
      x: 94,
      y: 30,
    },
  ] as TimelineDot[],

  bRollItems: [
    {
      id: 'broll-01',
      code: 'POL // 01',
      title: '2:14 AM — WALNUT DESK & .NET 8 PROFILER',
      subtitle: 'Lamplight session debugging async cancellation tokens',
      date: 'NOV 2025 · BENGALURU',
      lensSpec: '35MM F/1.4 · ISO 800 · 1/60S',
      caption: 'Single warm tungsten bulb over dark walnut. Flame graphs on the left monitor, LoRA loss curves on the right.',
      artifactType: 'polaroid',
      rotationDeg: -2.5,
    },
    {
      id: 'broll-02',
      code: 'CHR // 02',
      title: 'MECHANICAL CHRONOGRAPH — CALIBRATED ESCAPEMENT',
      subtitle: '28,800 vph balance wheel study',
      date: 'OCT 2025 · STUDIO ARCHIVE',
      lensSpec: '90MM MACRO · F/2.8 · ISO 400',
      caption: 'Why I love mechanical watches and deterministic AST parsers: no hidden state, no hallucinated ticks.',
      artifactType: 'watch',
      rotationDeg: 1.8,
    },
    {
      id: 'broll-03',
      code: 'DRY // 03',
      title: 'LEATHER FIELD DIARY — PAGE 47: NF4 ENTROPY',
      subtitle: 'Hand-drawn quantile bins for 4-bit NormalFloat',
      date: 'AUG 2025 · NOTEBOOK',
      lensSpec: '50MM F/2.0 · LAMPLIGHT',
      caption: 'Sketching why normal distribution quantiles save 73% VRAM without collapsing reasoning perplexity.',
      artifactType: 'diary',
      rotationDeg: -1.2,
    },
    {
      id: 'broll-04',
      code: 'SKT // 04',
      title: 'JESKO ATTACK REAR WING & VENTURI TUNNEL STUDY',
      subtitle: '1,400 kg peak downforce at 250 km/h',
      date: 'SEP 2025 · AERODYNAMICS NOTE',
      lensSpec: 'INK & GOLD LEAF ON COTTON PAPER',
      caption: 'Top-mounted active twin-profile wing suspended from the engine cover to keep the underfloor气流 undisturbed.',
      artifactType: 'sketch',
      rotationDeg: 2.4,
    },
    {
      id: 'broll-05',
      code: 'TRM // 05',
      title: 'SONARCLOUD GRADE A — ZERO VULNERABILITY RUN',
      subtitle: 'VERO deterministic gate benchmark verification',
      date: 'DEC 2025 · CI/CD PIPELINE',
      lensSpec: 'TERMINAL CAPTURE · 31.4MS',
      caption: '45 real GitHub PR diffs parsed in 31.4ms. S2068 and S3649 caught deterministically before any LLM token is billed.',
      artifactType: 'terminal',
      rotationDeg: -1.8,
    },
    {
      id: 'broll-06',
      code: 'POL // 06',
      title: 'ESPRESSO, BRASS CALIPERS & KEY FOB PROTOTYPE',
      subtitle: 'Weekend material study in brushed brass and carbon',
      date: 'JAN 2026 · PRIVATE GARAGE',
      lensSpec: '35MM F/1.4 · ISO 640',
      caption: 'Old-money materials—stitched saddle leather, unlacquered brass, and autoclave pre-preg carbon fibre.',
      artifactType: 'polaroid',
      rotationDeg: 1.5,
    },
  ] as BRollItem[],

  jeskoChapters: [
    {
      number: '01',
      index: 1,
      id: 'jesko-chapter-1',
      title: 'AWAKENING',
      serifAccent: 'The Ghost Stirs',
      subtitle: 'HOLD TO IGNITE THE 5.0L TWIN-TURBO FLAT-PLANE V8',
      description:
        'In the dark behind the 6-foot mirror rests The Ghost—the Koenigsegg Jesko Attack. With no flywheel and a 180-degree flat-plane crankshaft milled from a single solid steel billet, it revs from idle to 7,800 RPM in 0.213 seconds.',
      specHighlight: 'REV RESPONSE',
      specValue: '0.213 SEC (IDLE TO 7,800 RPM)',
      interactionHint: 'Hold IGNITE to wake the twin-turbo V8 and illuminate the dihedral synchro-helix bay.',
    },
    {
      number: '02',
      index: 2,
      id: 'jesko-chapter-2',
      title: 'ORIGIN',
      serifAccent: 'Ängelholm Bloodline',
      subtitle: 'NAMED AFTER JESKO VON KOENIGSEGG · ENGINEERED WITHOUT COMPROMISE',
      description:
        'Built in a former Swedish Air Force fighter-jet hangar in Ängelholm, bearing the Ghost Squadron insignia. Every bracket, carbon tub layer, and triplex damper is engineered from first principles—just like deterministic software architecture.',
      specHighlight: 'MONOCOQUE TORSIONAL RIGIDITY',
      specValue: '65,000 NM / DEGREE',
      interactionHint: 'Orbit the chassis silhouette and inspect the Ghost Squadron heritage markers.',
    },
    {
      number: '03',
      index: 3,
      id: 'jesko-chapter-3',
      title: 'ANATOMY',
      serifAccent: 'X-Ray Tolerance',
      subtitle: 'LIGHT SPEED TRANSMISSION (LST) & TRIPLEX SUSPENSION',
      description:
        'Peel back the carbon-kevlar bodywork to inspect the 9-speed, 7-clutch Light Speed Transmission. Ultimate Power On Demand (UPOD) jumps directly to the optimal gear for maximum acceleration in 20 milliseconds—skipping intermediate ratios entirely.',
      specHighlight: 'GEAR SHIFT LATENCY',
      specValue: '< 20 MS (MULTI-CLUTCH UPOD)',
      interactionHint: 'Toggle X-Ray Anatomy to inspect the twin ceramic turbos, LST gearbox, and Triplex damper.',
    },
    {
      number: '04',
      index: 4,
      id: 'jesko-chapter-4',
      title: 'VELOCITY',
      serifAccent: 'Quarter-Mile Telemetry',
      subtitle: 'THE GHOST VS. YOUR SHADOW · LAUNCH CONTROL & TIMESLIP',
      description:
        'Stage The Ghost at the nocturnal strip. Hold launch control, release on the gold tree, and race against Your Shadow (your fastest recorded telemetry replay). Every run prints a verifiable quarter-mile timeslip.',
      specHighlight: 'PEAK OUTPUT (E85)',
      specValue: '1,600 HP @ 7,800 RPM / 1,500 NM',
      interactionHint: 'Stage and launch The Ghost against Your Shadow for an official quarter-mile timeslip.',
    },
    {
      number: '05',
      index: 5,
      id: 'jesko-chapter-5',
      title: 'SIDEWAYS',
      serifAccent: 'Slip-Angle Vectoring',
      subtitle: 'REAR-WHEEL STEERING & ACTIVE AERODYNAMIC YAW TELEMETRY',
      description:
        'Active rear-wheel steering and electronic differential vectoring balance 1,500 Nm of torque on the knife-edge of traction. Monitor slip angle, lateral G, and tire thermal load across the nocturnal skidpad.',
      specHighlight: 'PEAK DOWNFORCE',
      specValue: '1,400 KG @ MAX VELOCITY',
      interactionHint: 'Modulate throttle and counter-steer inside the drift telemetry HUD.',
    },
    {
      number: '06',
      index: 6,
      id: 'jesko-chapter-6',
      title: 'CHROMA',
      serifAccent: 'Bespoke Atelier',
      subtitle: 'EXPOSED KEVLAR CARBON, 24K GOLD LEAF & AMETHYST LACQUER',
      description:
        'Configure The Ghost inside the private commissioning bay. Switch between Naked KNC Carbon, Imperial Gold Leaf Pinstripe, Nocturnal Obsidian, and UV Amethyst Clearcoat with anodized brass calipers.',
      specHighlight: 'FINISH TOLERANCE',
      specValue: 'HAND-LAID SYMMETRIC HERRINGBONE WEAVE',
      interactionHint: 'Drag across the bodywork or select bespoke finishes to repaint The Ghost in real time.',
    },
    {
      number: '07',
      index: 7,
      id: 'jesko-chapter-7',
      title: 'NUMBERS',
      serifAccent: 'The Spec Matrix',
      subtitle: 'HYPERCAR ENGINEERING MEETS PRODUCTION AI METRICS',
      description:
        'Side-by-side precision: 1,600 HP / 1,420 kg curb weight / 65,000 Nm/deg rigidity alongside Vignesh K N’s production benchmarks: <35ms AST PR gating, -73% QLoRA VRAM compression, and 6,000+ enterprise users.',
      specHighlight: 'POWER-TO-WEIGHT RATIO',
      specValue: '1.12 HP / KG (E85 BIOFUEL)',
      interactionHint: 'Compare mechanical and software latency benchmarks in the big-number grid.',
    },
    {
      number: '08',
      index: 8,
      id: 'jesko-chapter-8',
      title: 'RETURN',
      serifAccent: 'Back to the Lamplight',
      subtitle: 'COMMISSION THE ARCHITECT · RETURN TO THE GARAGE',
      description:
        'The V8 ticks cool in the dark. Whether you need a principal engineer to architect deterministic AI systems, fine-tune domain LLMs, or scale .NET 8 & Azure cloud backends—the workstation is open.',
      specHighlight: 'DIRECT CHANNEL',
      specValue: 'VIGNESHKNAGARAJ@OUTLOOK.COM',
      interactionHint: 'Return 180° to the garage workstation or open the full engineering dossier.',
    },
  ] as JeskoChapter[],

  resume: {
    name: 'Vignesh K N',
    title: 'AI Software Engineer & Systems Architect',
    summary:
      'AI Software Engineer with 4+ years of production experience building enterprise .NET Core 8 backends, Azure serverless pipelines, QLoRA 4-bit fine-tuned LLMs, hybrid Cosmos DB RAG architectures, and deterministic AST code-review gates.',
    email: 'vigneshknagaraj@outlook.com',
    github: 'https://github.com/KN-Vignesh',
    linkedin: 'https://www.linkedin.com/in/vignesh-k-n/',
    portfolioUrl: 'https://vignesh-k-n.is-a.dev/',
    pdfDownloadUrl: '/Vignesh_K_N_Resume.pdf',
    apiDownloadUrl: '/api/resume/download',
    experience: [
      {
        company: 'ACL Digital',
        role: 'Software Engineer (AI & Full-Stack Systems)',
        period: 'Aug 2024 – Present',
        location: 'Bengaluru, India',
        highlights: [
          'Architecting full-stack enterprise modules integrating Agentic AI workflows, LLM APIs, and RLHF evaluation pipelines with .NET Core 8 and Angular 18.',
          'Engineered deterministic validation gates and structured JSON tool contracts reducing hallucinated outputs to 0% on critical workflows.',
          'Optimized SQL Server and REST API throughput, cutting P95 latency by 45% across high-concurrency enterprise services.',
        ],
      },
      {
        company: 'Enmarq Technologies',
        role: 'Software Engineer',
        period: 'Aug 2022 – Aug 2024',
        location: 'Bengaluru, India',
        highlights: [
          'Designed and scaled event-driven Azure Functions, Service Bus pipelines, and Cosmos DB vector search indices with sub-80ms retrieval latency.',
          'Led enterprise Privileged Access Management (PAM) deployment and RBAC governance supporting 6,000+ corporate users.',
          'Built automated CI/CD quality gates and resilient microservice integrations with 99.95% production availability.',
        ],
      },
      {
        company: 'Enmarq Technologies',
        role: 'Software Engineering Intern',
        period: 'Feb 2022 – Jul 2022',
        location: 'Bengaluru, India',
        highlights: [
          'Developed RESTful backend services in C# / .NET and automated unit testing harnesses.',
        ],
      },
    ],
    education: {
      degree: 'Bachelor of Engineering (B.E.)',
      institution: 'KVG College of Engineering',
      year: '2019',
    },
    certifications: [
      'Oracle Cloud Infrastructure Generative AI Certified Professional',
      'Microsoft Certified: Azure Data Fundamentals (DP-900)',
      'Microsoft Certified: Azure Fundamentals (AZ-900)',
    ],
    skillGroups: [
      {
        category: 'AI & LLM Engineering',
        skills: ['QLoRA / LoRA (PEFT)', 'PyTorch', 'Hugging Face Transformers', 'BERT / CNNs', 'SHAP XAI', 'RAG & Cosmos DB Vector Search', 'LangGraph / CrewAI'],
      },
      {
        category: 'Enterprise Backend & Cloud',
        skills: ['.NET Core 8 / C#', 'Python / FastAPI', 'Node.js / Express', 'Azure Functions & Service Bus', 'Docker', 'SQL Server / PostgreSQL'],
      },
      {
        category: 'Frontend, 3D & Quality Gates',
        skills: ['React 19 / TypeScript', 'Angular 18', 'Three.js / WebGL', 'SonarQube AST Rules', 'Pydantic v2 Contracts'],
      },
    ],
  },

  jeskoExperience: {
    brandMark: 'KOENIGSEGG // THE GHOST',
    modelSubtitle: '2023 JESKO ATTACK · 127-MESH REAL-TIME WEBGL TELEMETRY',
    doorsOpenLabel: 'CLOSE DIHEDRAL DOORS',
    doorsClosedLabel: 'OPEN DIHEDRAL DOORS',
    hornFlashLabel: 'FLASH & HORN [H]',
    orbitHint: 'DRAG TO ORBIT 360° · KEYS 1–8 SWITCH CHAPTERS',
    chapter01: {
      eyebrow: '01 / AWAKENING',
      torchPrompt: 'Move to light the dark',
      igniteTitle: 'Ignite',
      igniteSub: 'Hold Space · or Click & Hold',
      instantIgniteBtn: 'Instant Ignite [Enter]',
      ignitedTitleTop: 'THE GHOST',
      ignitedTitleBottom: 'OF ÄNGELHOLM',
      scrollHint: 'Proceed to Chapter 02 · Origin →',
    },
    chapter02: {
      eyebrow: '02 / ORIGIN',
      headlineTop: 'BORN IN',
      headlineAccent: 'ÄNGELHOLM',
      paragraphs: [
        'Every Koenigsegg Jesko Attack leaves the former Swedish Air Force F10 fighter-jet squadron hangar in Ängelholm wearing the Ghost emblem—a tribute to the nocturnal pilots who launched before dawn.',
        'A 5.0-litre twin-turbo V8 with the world’s lightest production V8 crankshaft (12.5 kg, 180° flat-plane milled from a single solid steel billet), paired with a 9-speed, 7-clutch Light Speed Transmission that shifts between any gear ratio in under 20 milliseconds.',
      ],
      coordinates: 'Ängelholm / 56.2925° N, 12.8561° E',
      cameraPresets: [
        { id: 'profile', label: 'SIDE SILHOUETTE' },
        { id: 'front', label: 'SPLITTER & CANARDS' },
        { id: 'wing', label: 'ACTIVE TOP-MOUNTED WING' },
        { id: 'cockpit', label: 'DIHEDRAL CANOPY' },
      ],
    },
    chapter03: {
      eyebrow: '03 / ANATOMY',
      subHint: 'Select a node to inspect · drag the X-Ray slider to peel back the carbon-kevlar skin',
      xrayLabel: 'X-Ray Scan',
      autoScanLabel: 'AUTO SCAN',
      hotspots: [
        {
          id: 'canopy',
          index: '01',
          name: 'Teardrop Canopy & Dihedral Doors',
          stat: '1.40M KG DOWNFORCE · SYNCHRO-HELIX ACTUATION',
          body: 'Wraparound fighter-jet polycarbonate & laminated glass canopy with Koenigsegg Dihedral Synchro-Helix doors that sweep outward and upward in a single sculptural arc.',
          cameraYaw: 0.65,
          cameraPitch: 0.22,
          cameraDist: 4.1,
        },
        {
          id: 'engine',
          index: '02',
          name: '5.0L Twin-Turbo Flat-Plane V8',
          stat: '1,600 HP (E85) · 1,500 NM · 8,500 RPM REDLINE',
          body: 'Twin ceramic-ball-bearing turbochargers with electric air-injection anti-lag and zero flywheel mass. Revs from idle to 7,800 RPM in 0.213 seconds.',
          cameraYaw: 2.35,
          cameraPitch: 0.34,
          cameraDist: 3.9,
        },
        {
          id: 'brakes',
          index: '03',
          name: '410mm Carbon-Ceramic 6-Piston Calipers',
          stat: '410×38MM FRONT · 395×32MM REAR · AIRCORE WHEELS',
          body: 'In-house Koenigsegg 6-piston monoblock calipers housed inside hollow Aircore carbon-fibre wheels, shedding 40% unsprung rotational inertia.',
          cameraYaw: 1.48,
          cameraPitch: 0.08,
          cameraDist: 3.6,
        },
        {
          id: 'lst',
          index: '04',
          name: '9-Speed LST & Triplex Rear Damper',
          stat: '7 WET MULTI-DISC CLUTCHES · <20MS UPOD SHIFT',
          body: 'Ultimate Power On Demand (UPOD) intelligence engages any optimal gear instantaneously without stepping through sequential ratios, stabilized by a horizontal Triplex anti-squat damper.',
          cameraYaw: -2.55,
          cameraPitch: 0.25,
          cameraDist: 4.2,
        },
      ],
    },
    chapter04: {
      eyebrow: '04 / VELOCITY — QUARTER-MILE TELEMETRY',
      stagePrompt: 'Hold [SPACE] or Button to Stage',
      armedPrompt: 'Release on GREEN · Tap [SPACE] to Shift',
      shiftingPrompt: 'Tap [SPACE] or UPSHIFT at 8,200 RPM!',
      foulPrompt: 'JUMP START — RED LIGHT FOUL',
      demoRunLabel: 'Auto-Launch Ideal Run',
      resetLabel: 'Stage Again',
      leftLaneShadow: 'YOUR SHADOW (BEST REPLAY)',
      leftLaneCpu: 'CPU // FACTORY TEST DRIVER',
      rightLanePlayer: 'YOU // THE GHOST',
      timeslipHeader: 'ÄNGELHOLM TEST STRIP // QUARTER-MILE TELEMETRY SLIP',
      timeslipSub: '402.34 M · FIA / NHRA OPTICAL TIMING BEAMS',
    },
    chapter05: {
      eyebrow: '05 / SIDEWAYS — SLIP-ANGLE VECTORING',
      prompt: 'Hold tyre to burn · drag left/right to swing the tail · or hold [SPACE]',
      stats: {
        score: 'Drift Score',
        temp: 'Tyre Temp',
        angle: 'Slip Angle',
        donuts: 'Donuts',
        bestCombo: 'Best Combo',
      },
    },
    chapter06: {
      eyebrow: '06 / CHROMA — BESPOKE COMMISSIONING ATELIER',
      dragHint: '360° Drag to Rotate · ←/→ Colour · ↑/↓ Finish',
      finishes: [
        { id: 'gloss', label: 'Gloss' },
        { id: 'satin', label: 'Satin' },
        { id: 'carbon', label: 'Carbon' },
        { id: 'pearl', label: 'Pearl' },
      ],
    },
    chapter07: {
      eyebrow: '07 / NUMBERS — HYPERCAR × AI ARCHITECTURE MATRIX',
      marqueeTop: 'KOENIGSEGG JESKO ATTACK · THE GHOST · 1,600 HP · 1,400 KG DOWNFORCE · <20 MS LST SHIFT · ',
      marqueeBottom: 'VIGNESH K N · DETERMINISTIC AST GATES <35 MS · QLORA 4-BIT NF4 -73% VRAM · .NET 8 & AZURE · ',
      specs: [
        { num: '5,065', unit: 'cc', label: 'Twin-Turbo 180° Flat-Plane V8' },
        { num: '1,600', unit: 'HP', label: 'Peak Output on E85 @ 7,800 RPM' },
        { num: '1,500', unit: 'Nm', label: 'Peak Torque @ 5,100 RPM' },
        { num: '2.5', unit: 's', label: '0 — 100 km/h Launch Telemetry' },
        { num: '1,400', unit: 'kg', label: 'Peak Aero Downforce @ Max Speed' },
        { num: '<20', unit: 'ms', label: '9-Speed LST Multi-Clutch Shift' },
        { num: '65,000', unit: 'Nm/°', label: 'Carbon Monocoque Torsional Rigidity' },
        { num: '31.4', unit: 'ms', label: 'VERO Deterministic AST PR Gate Latency' },
      ],
    },
    chapter08: {
      eyebrow: '08 / RETURN',
      titleTop: 'THE NIGHT',
      titleBottom: 'REMEMBERS',
      replayBtn: 'Replay the night (Ch. 01)',
      returnGarageBtn: '← Turn 180° Back to Garage',
      signatureLead: 'Crafted by',
      signatureName: 'Vignesh K N',
      modelCredit: '3D Hypercar Asset: 2023 Koenigsegg Jesko Attack (Sketchfab CC-BY · Upgraded 127-Mesh PBR Pipeline)',
    },
  },
} as const;

