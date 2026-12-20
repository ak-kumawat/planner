export const DEFAULT_SETTINGS = {
  userName: 'Candidate',
  targetPackageLpa: '45',
  targetDateIso: '2027-07-01T00:00:00+05:30',
  startDateIso: '2026-12-12T00:00:00+05:30',
  dailyTargetHours: '6',
  weeklyTargetHours: '42',
  aiProvider: 'smart',
  aiModel: 'gemini-2.5-flash',
  aiBaseUrl: '',
  aiApiKey: '',
  pomodoroMinutes: '50',
  breakMinutes: '10'
};

export const SEED_TRACKS = [
  {
    id: 'dsa-sys',
    name: 'DSA (Striver A2Z & SDE Sheet Standard) + CS Core',
    shortName: 'DSA (Striver Sheet)',
    color: '#FB7185',
    description: 'Striver A2Z & SDE Sheet standard progression: Basics, Arrays, Binary Search, Recursion, Trees, Graphs, DP, Tries & System Design.',
    weight: 0.22,
    sortOrder: 1
  },
  {
    id: 'basic-ml',
    name: 'Basic ML & Classical Foundations',
    shortName: 'Basic ML',
    color: '#38BDF8',
    description: 'Math, statistics, feature engineering, linear/logistic models, tree ensembles, clustering, and classical ML pipelines.',
    weight: 0.18,
    sortOrder: 2
  },
  {
    id: 'good-ml',
    name: 'Good ML, Deep Learning & MLOps',
    shortName: 'Good ML & DL',
    color: '#A78BFA',
    description: 'Neural nets, PyTorch internals, CNNs, Transformers, Recommenders, MLOps, ONNX/Quantization & ML System Design.',
    weight: 0.20,
    sortOrder: 3
  },
  {
    id: 'genai-llm',
    name: 'GenAI, LLMs & Agentic Systems',
    shortName: 'GenAI & LLMs',
    color: '#34D399',
    description: 'Tokenization, KV-cache, Production RAG, LoRA/QLoRA fine-tuning, DPO, LangGraph Agents, MCP, Evals & vLLM.',
    weight: 0.22,
    sortOrder: 4
  },
  {
    id: 'webd',
    name: 'WebD & Full-Stack AI Engineering',
    shortName: 'WebD & Full-Stack',
    color: '#FBBF24',
    description: 'HTML/CSS, JS Event Loop, TypeScript, React 19/Next.js, Node/FastAPI SSE, Postgres/pgvector, Auth, Docker & Cloud.',
    weight: 0.18,
    sortOrder: 5
  }
];

function makeSubtopics(labels) {
  return labels.map((label, idx) => ({
    id: `sub-${idx + 1}`,
    label,
    done: false
  }));
}

export const SEED_MODULES = [
  {
    id: 'dsa-01',
    trackId: 'dsa-sys',
    sortOrder: 1,
    title: 'Step 1-2: Striver Basics, Math, Hashing & Sorting Techniques',
    tier: 'foundation',
    targetHours: 10,
    description: 'Striver A2Z Steps 1 & 2: Complexity analysis, basic math, recursion basics, hashing, Selection/Bubble/Insertion/Merge/Quick Sort.',
    subtopics: makeSubtopics([
      'Time & Space Complexity + Basic Math (GCD, Primes, Divisors)',
      'Basic Recursion & Frequency Hashing patterns',
      'Merge Sort & Quick Sort (partition & recursion tree)',
      'Counting Sort / Cyclic Sort fundamentals'
    ]),
    interviewPrompt: 'Explain why QuickSort is preferred in-memory over MergeSort despite O(n^2) worst-case.'
  },
  {
    id: 'dsa-02',
    trackId: 'dsa-sys',
    sortOrder: 2,
    title: 'Step 3: Arrays (Easy -> Medium -> Hard Striver Sheet)',
    tier: 'foundation',
    targetHours: 18,
    description: 'Striver A2Z Step 3: Two pointers, Kadane’s, Dutch National Flag, Next Permutation, Merge Intervals, 3Sum/4Sum, Inversions.',
    subtopics: makeSubtopics([
      'Prefix sums, Subarray Sum Equals K & Longest Subarray with K',
      'Kadane’s Algorithm, Stock Buy/Sell & Dutch National Flag (0s,1s,2s)',
      'Next Permutation, Rotate Matrix, Spiral Matrix & Set Matrix Zeroes',
      '3Sum, 4Sum, Merge Overlapping Intervals & Count Inversions'
    ]),
    interviewPrompt: 'Derive Next Permutation and Boyer-Moore Majority Voting (n/2 and n/3) in O(1) space.'
  },
  {
    id: 'dsa-03',
    trackId: 'dsa-sys',
    sortOrder: 3,
    title: 'Step 4: Binary Search (1D, Answer Space & 2D Arrays)',
    tier: 'intermediate',
    targetHours: 14,
    description: 'Striver A2Z Step 4: Lower/Upper bound, Rotated Sorted Array, Peak Element, Koko Eating Bananas, Book Allocation, Median of 2 Sorted Arrays.',
    subtopics: makeSubtopics([
      'Lower/Upper Bound, Search in Rotated Sorted Array I & II',
      'Peak Element, Single Element in Sorted Array & Min in Rotated',
      'BS on Answers: Koko Bananas, Aggressive Cows, Book Allocation',
      'Median of Two Sorted Arrays & Search in 2D Matrix I/II'
    ]),
    interviewPrompt: 'Prove the invariant for Book Allocation / Painter Partition binary search on answer space.'
  },
  {
    id: 'dsa-04',
    trackId: 'dsa-sys',
    sortOrder: 4,
    title: 'Step 5-6: Strings & Linked Lists (Singly, Doubly & Hard)',
    tier: 'foundation',
    targetHours: 12,
    description: 'Striver A2Z Steps 5 & 6: Anagrams, Palindromes, KMP/Rabin-Karp, Reverse LL, Cycle Detection, Merge K Lists, Clone with Random Ptr.',
    subtopics: makeSubtopics([
      'Strings: Longest Palindromic Substring, Roman/Atoi & Sort by Freq',
      'LL Basics: Reverse (Iter/Rec), Middle, Tortoise-Hare Cycle & Y-Intersection',
      'LL Medium: Palindrome LL, Odd-Even, Remove Nth Node & Sort LL',
      'LL Hard: Reverse Nodes in K-Group, Flatten LL & Copy List w/ Random Ptr'
    ]),
    interviewPrompt: 'Prove why Floyd’s Tortoise and Hare finds the exact cycle entry node.'
  },
  {
    id: 'dsa-05',
    trackId: 'dsa-sys',
    sortOrder: 5,
    title: 'Step 7-8: Recursion, Backtracking & Bit Manipulation',
    tier: 'intermediate',
    targetHours: 14,
    description: 'Striver A2Z Steps 7 & 8: Subsets, Combination Sum I/II, Permutations, N-Queens, Sudoku Solver, Word Search, Bit tricks.',
    subtopics: makeSubtopics([
      'Subsets I/II, Combination Sum I/II & Subset Sum',
      'Permutations, Palindrome Partitioning & Letter Combinations',
      'N-Queens, Sudoku Solver, M-Coloring & Word Search',
      'Bit Manipulation: Single Number I/II/III, Power Set & XOR tricks'
    ]),
    interviewPrompt: 'Explain how pruning and bitmasks optimize N-Queens and Subset generation.'
  },
  {
    id: 'dsa-06',
    trackId: 'dsa-sys',
    sortOrder: 6,
    title: 'Step 9-11: Stack, Queue, Sliding Window & Heaps',
    tier: '40lpa',
    targetHours: 16,
    description: 'Striver A2Z Steps 9-11: Monotonic stack, LRU/LFU Cache, Sliding Window Max, Longest Substring w/o Repeat, Median Stream, Task Scheduler.',
    subtopics: makeSubtopics([
      'Monotonic Stack: Next Greater Element, Asteroid Collision & Largest Rectangle',
      'Design LRU Cache & LFU Cache in O(1)',
      'Sliding Window: Longest Unique Substring, Max Consecutive Ones III & Min Window Substring',
      'Heaps: Kth Largest, Merge K Sorted Lists & Find Median from Data Stream'
    ]),
    interviewPrompt: 'Walk through O(1) get/put pointer updates for LFU Cache and Monotonic Deque for Sliding Window Max.'
  },
  {
    id: 'dsa-07',
    trackId: 'dsa-sys',
    sortOrder: 7,
    title: 'Step 12-13: Greedy Algorithms & Binary Trees / BST',
    tier: '40lpa',
    targetHours: 18,
    description: 'Striver A2Z Steps 12-14: N Meetings, Jump Game, Candy, Traversals, Views, LCA, Morris Traversal, Serialize/Deserialize, BST Iterator.',
    subtopics: makeSubtopics([
      'Greedy: Jump Game I/II, Job Sequencing, Min Platforms & Candy',
      'BT Traversals (Morris O(1) space), Height, Diameter & Max Path Sum',
      'BT Views (Top/Bottom/Left/Right), LCA, Burn Tree & Serialize/Deserialize',
      'BST: Validate BST, Kth Smallest, Construct from Preorder & Largest BST'
    ]),
    interviewPrompt: 'Explain Morris Inorder Traversal threading and how you clean up temporary links.'
  },
  {
    id: 'dsa-08',
    trackId: 'dsa-sys',
    sortOrder: 8,
    title: 'Step 15: Graphs (BFS/DFS, Topo Sort, Shortest Path & DSU)',
    tier: '40lpa',
    targetHours: 22,
    description: 'Striver A2Z Step 15: Number of Islands, Rotten Oranges, Bipartite, Kahn’s Topo Sort, Word Ladder, Dijkstra, Bellman-Ford, Floyd-Warshall, Kruskal DSU, Tarjan Bridges.',
    subtopics: makeSubtopics([
      'BFS/DFS: Islands, Rotten Oranges, Cycle Detection (Undirected/Directed)',
      'Topo Sort (DFS & Kahn’s BFS), Course Schedule I/II & Alien Dictionary',
      'Shortest Path: Word Ladder I/II, Dijkstra, Bellman-Ford & Floyd-Warshall',
      'MST & DSU: Disjoint Set (Rank/Size), Kruskal, Accounts Merge & Bridges (Tarjan)'
    ]),
    interviewPrompt: 'When does Dijkstra fail, and when do you switch to 0-1 BFS, Bellman-Ford, or Topo+Relaxation?'
  },
  {
    id: 'dsa-09',
    trackId: 'dsa-sys',
    sortOrder: 9,
    title: 'Step 16: Dynamic Programming (1D, Grids, Subsequences, Strings, LIS, MCM)',
    tier: '40lpa',
    targetHours: 28,
    description: 'Striver A2Z Step 16: House Robber, Ninja Training, Grid Paths, 0/1 & Unbounded Knapsack, Coin Change, LCS, Edit Distance, Stocks, LIS, Partition DP.',
    subtopics: makeSubtopics([
      '1D & 2D Grids: Climbing Stairs, House Robber I/II, Unique Paths & Min Path Sum',
      'Subsequences: Subset Sum, 0/1 Knapsack, Coin Change I/II & Target Sum',
      'DP on Strings: LCS, Longest Palindromic Subseq, Edit Distance & Wildcard Matching',
      'DP on Stocks (all 6 variants), LIS (Binary Search O(n log n)) & MCM / Burst Balloons'
    ]),
    interviewPrompt: 'Convert a top-down memoized DP on Strings into an O(min(n, m)) space-optimized tabulation.'
  },
  {
    id: 'dsa-10',
    trackId: 'dsa-sys',
    sortOrder: 10,
    title: 'Step 17-18: Tries & Advanced String Matching',
    tier: 'intermediate',
    targetHours: 8,
    description: 'Striver A2Z Steps 17-18: Implement Trie I/II, Max XOR of Two Numbers, KMP LPS array, Z-Algorithm & Rolling Hash.',
    subtopics: makeSubtopics([
      'Implement Trie (Prefix Tree) insert/search/startsWith & countWordsEqualTo',
      'Longest Word with All Prefixes & Number of Distinct Substrings',
      'Bitwise Trie: Maximum XOR of Two Numbers & Offline Queries',
      'String Matching: KMP (LPS table), Z-Function & Rabin-Karp'
    ]),
    interviewPrompt: 'How does a Bitwise Trie solve Maximum XOR queries in O(32 * N)?'
  },
  {
    id: 'dsa-11',
    trackId: 'dsa-sys',
    sortOrder: 11,
    title: 'Distributed System Design & CS Core (OS, DBMS, CN, SQL)',
    tier: '40lpa',
    targetHours: 18,
    description: 'Consistent hashing, CAP, Kafka, Rate Limiters, URL Shortener, plus OS threads/paging, DBMS B+Trees/ACID, CN TCP/HTTP/TLS & SQL Window Functions.',
    subtopics: makeSubtopics([
      'HLD: Load Balancers, Caching, Sharding, Consistent Hashing & Message Queues',
      'Classic HLD: Rate Limiter, URL Shortener, Notification & Chat Systems',
      'OS & DBMS: Deadlocks, Virtual Memory, Indexing, ACID Isolation & WAL',
      'CN & SQL: DNS/TCP/TLS 1.3/HTTP2 + SQL Window Functions (RANK/LAG/CTE)'
    ]),
    interviewPrompt: 'Design a globally distributed rate limiter and explain PostgreSQL MVCC isolation levels.'
  },
  {
    id: 'dsa-12',
    trackId: 'dsa-sys',
    sortOrder: 12,
    title: '40+ LPA Mock Interviews, STAR Stories & Resume Proof-of-Work',
    tier: '40lpa',
    targetHours: 10,
    description: 'Timed coding + ML/LLM/WebD architecture mocks, 6 STAR behavioral stories, 1-page metric-driven resume & outreach funnel.',
    subtopics: makeSubtopics([
      '1-page ATS resume with quantified latency, accuracy & scale metrics',
      '6 STAR stories (ownership, ambiguity, debugging & technical conflict)',
      '2 timed DSA + System Design mock interviews',
      '2 timed ML / GenAI / Full-Stack architecture deep-dive mocks'
    ]),
    interviewPrompt: 'Pitch your flagship AI/ML full-stack project architecture end-to-end in 4 minutes.'
  },
  {
    id: 'bml-01',
    trackId: 'basic-ml',
    sortOrder: 1,
    title: 'Linear Algebra, Matrix Calculus & Probability for ML',
    tier: 'foundation',
    targetHours: 14,
    description: 'Eigenvalues/SVD, Jacobians, Bayes theorem, MLE vs MAP, and distributions behind ML algorithms.',
    subtopics: makeSubtopics([
      'Matrix ops, rank, eigenvalues & SVD',
      'Multivariate gradients, Jacobians & chain rule',
      'Conditional probability, Bayes rule & distributions',
      'MLE vs MAP derivation for regression'
    ]),
    interviewPrompt: 'Derive why L2 regularization corresponds to a Gaussian prior in MAP estimation.'
  },
  {
    id: 'bml-02',
    trackId: 'basic-ml',
    sortOrder: 2,
    title: 'EDA, NumPy Vectorization, Pandas & Statistical Testing',
    tier: 'foundation',
    targetHours: 10,
    description: 'Fast vectorized data wrangling, hypothesis testing, p-values, confidence intervals, and A/B test math.',
    subtopics: makeSubtopics([
      'NumPy broadcasting & memory-efficient arrays',
      'Pandas groupby, window functions & joins',
      'Hypothesis testing, t-test, chi-square & A/B power',
      'Detecting outliers, skew & data drift'
    ]),
    interviewPrompt: 'How do you determine sample size and handle peeking in an online A/B test?'
  },
  {
    id: 'bml-03',
    trackId: 'basic-ml',
    sortOrder: 3,
    title: 'Feature Engineering, Encoding & Data Leakage Prevention',
    tier: 'foundation',
    targetHours: 10,
    description: 'Target encoding, scaling, time-series splits, sklearn Pipelines, and catching subtle train-test leakage.',
    subtopics: makeSubtopics([
      'Missing value imputation strategies',
      'One-hot, ordinal & out-of-fold target encoding',
      'Scikit-learn ColumnTransformer & Pipeline',
      'Temporal & group leakage audit checklists'
    ]),
    interviewPrompt: 'Give 3 subtle ways target leakage happens in tabular ML pipelines and how to prevent each.'
  },
  {
    id: 'bml-04',
    trackId: 'basic-ml',
    sortOrder: 4,
    title: 'Linear & Logistic Regression from Scratch (NumPy)',
    tier: 'foundation',
    targetHours: 10,
    description: 'Implement gradient descent, normal equation, log-loss, sigmoid, and multiclass softmax from zero.',
    subtopics: makeSubtopics([
      'Batch, mini-batch & SGD in pure NumPy',
      'Closed-form normal equation & conditioning',
      'Binary cross-entropy & gradient derivation',
      'Softmax regression & numerical log-sum-exp trick'
    ]),
    interviewPrompt: 'Why do we use log-loss instead of MSE for logistic regression?'
  },
  {
    id: 'bml-05',
    trackId: 'basic-ml',
    sortOrder: 5,
    title: 'Bias-Variance Tradeoff, L1/L2 Regularization & Validation',
    tier: 'foundation',
    targetHours: 8,
    description: 'Diagnosing underfitting/overfitting, ElasticNet geometry, Stratified/Group K-Fold, and ROC-AUC vs PR-AUC.',
    subtopics: makeSubtopics([
      'Bias-variance decomposition intuition & curves',
      'L1 sparsity vs L2 weight shrinkage geometry',
      'K-Fold, Stratified, Group & TimeSeriesSplit',
      'Precision, Recall, F1, ROC-AUC, PR-AUC & LogLoss'
    ]),
    interviewPrompt: 'When does PR-AUC tell a dramatically different story than ROC-AUC?'
  },
  {
    id: 'bml-06',
    trackId: 'basic-ml',
    sortOrder: 6,
    title: 'Decision Trees, Random Forests & Bagging Internals',
    tier: 'intermediate',
    targetHours: 10,
    description: 'Gini vs Entropy split criteria, CART pruning, bootstrap aggregation, OOB error, and feature importance traps.',
    subtopics: makeSubtopics([
      'CART split search, Gini impurity & Entropy',
      'Pre-pruning, cost-complexity pruning & depth control',
      'Bagging variance reduction & OOB evaluation',
      'MDI vs permutation importance & SHAP basics'
    ]),
    interviewPrompt: 'Why does Random Forest reduce variance without increasing bias significantly?'
  },
  {
    id: 'bml-07',
    trackId: 'basic-ml',
    sortOrder: 7,
    title: 'Gradient Boosting: XGBoost, LightGBM & CatBoost',
    tier: '40lpa',
    targetHours: 14,
    description: 'Second-order Taylor expansion in XGBoost, histogram binning, leaf-wise LightGBM, and CatBoost ordered boosting.',
    subtopics: makeSubtopics([
      'Residual fitting & functional gradient descent',
      'XGBoost second-order Hessian objective & regularization',
      'LightGBM GOSS, EFB & leaf-wise growth',
      'CatBoost symmetric trees & ordered target stats'
    ]),
    interviewPrompt: 'Explain how XGBoost uses both gradients and Hessians to compute optimal leaf weights.'
  },
  {
    id: 'bml-08',
    trackId: 'basic-ml',
    sortOrder: 8,
    title: 'Unsupervised Learning: K-Means, DBSCAN, PCA & UMAP',
    tier: 'intermediate',
    targetHours: 9,
    description: 'Centroid initialization (K-Means++), density clustering, GMMs/EM, PCA via eigendecomposition, and manifold viz.',
    subtopics: makeSubtopics([
      'K-Means++, Elbow/Silhouette & failure modes',
      'DBSCAN & HDBSCAN density clustering',
      'Gaussian Mixture Models & EM intuition',
      'PCA variance retention vs t-SNE & UMAP'
    ]),
    interviewPrompt: 'Compare PCA and UMAP on linearity, global structure preservation, and out-of-sample projection.'
  },
  {
    id: 'bml-09',
    trackId: 'basic-ml',
    sortOrder: 9,
    title: 'Hyperparameter Tuning (Optuna) & Imbalanced Learning',
    tier: 'intermediate',
    targetHours: 8,
    description: 'Bayesian optimization with TPE, class weighting, threshold tuning, calibration curves, and focal loss.',
    subtopics: makeSubtopics([
      'Grid vs Random vs Bayesian TPE (Optuna)',
      'Class weights, SMOTE pitfalls & threshold tuning',
      'Probability calibration (Platt scaling & Isotonic)',
      'SHAP explainability dashboards for stakeholders'
    ]),
    interviewPrompt: 'Why does oversampling before CV split invalidate your validation metrics?'
  },
  {
    id: 'bml-10',
    trackId: 'basic-ml',
    sortOrder: 10,
    title: 'Classical ML Production Pipeline + FastAPI Microservice',
    tier: '40lpa',
    targetHours: 12,
    description: 'Ship a reproducible tabular ML service with schema validation, artifact versioning, latency benchmarks & tests.',
    subtopics: makeSubtopics([
      'Clean training & inference modular codebase',
      'Pydantic input validation & batch/real-time endpoints',
      'Prediction logging & drift checks',
      'Pytest suite & Dockerfile containerization'
    ]),
    interviewPrompt: 'How do you guarantee identical feature transformations between offline training and online serving?'
  },
  {
    id: 'gml-01',
    trackId: 'good-ml',
    sortOrder: 1,
    title: 'Neural Nets, Backprop & Optimizers from Scratch',
    tier: 'foundation',
    targetHours: 12,
    description: 'Build a micrograd-style autograd engine, activations (GELU/SiLU), LayerNorm/BatchNorm, and AdamW.',
    subtopics: makeSubtopics([
      'Scalar & tensor computational graph + reverse-mode autodiff',
      'Vanishing/exploding gradients, Xavier & Kaiming init',
      'SGD+Momentum, RMSProp, Adam & decoupled AdamW',
      'Cosine warmup learning rate schedules'
    ]),
    interviewPrompt: 'Why is AdamW mathematically different from Adam with L2 weight decay?'
  },
  {
    id: 'gml-02',
    trackId: 'good-ml',
    sortOrder: 2,
    title: 'PyTorch Mastery: Tensors, Datasets, DDP & Custom Loops',
    tier: 'intermediate',
    targetHours: 14,
    description: 'Strides/views, custom Dataset/DataLoader, torch.compile, profiling, and clean training harnesses.',
    subtopics: makeSubtopics([
      'Tensor memory layout, strides, broadcasting & einsum',
      'Custom Dataset, DataLoader num_workers & pin_memory',
      'Clean train/eval loop, checkpointing & gradient clipping',
      'PyTorch profiler & GPU bottleneck diagnosis'
    ]),
    interviewPrompt: 'What happens under the hood when you call loss.backward() followed by optimizer.step()?'
  },
  {
    id: 'gml-03',
    trackId: 'good-ml',
    sortOrder: 3,
    title: 'CNN Architectures, ResNets & Transfer Learning',
    tier: 'intermediate',
    targetHours: 10,
    description: 'Receptive fields, depthwise separable convs, residual skip connections, fine-tuning backbones & Grad-CAM.',
    subtopics: makeSubtopics([
      'Conv arithmetic, receptive fields & pooling',
      'Residual connections & gradient highway intuition',
      'Transfer learning, layer freezing & differential LR',
      'Modern ConvNeXt & EfficientNet design patterns'
    ]),
    interviewPrompt: 'Why do residual connections enable training 100+ layer networks without degradation?'
  },
  {
    id: 'gml-04',
    trackId: 'good-ml',
    sortOrder: 4,
    title: 'Sequence Modeling: RNNs, LSTMs, Seq2Seq & Bahdanau Attention',
    tier: 'intermediate',
    targetHours: 10,
    description: 'BPTT bottlenecks, LSTM gating math, seq2seq information bottleneck, and how attention solved long context.',
    subtopics: makeSubtopics([
      'RNN recurrence & BPTT gradient instability',
      'LSTM forget/input/output gates & cell state',
      'Encoder-decoder Seq2Seq & teacher forcing',
      'Additive vs multiplicative attention mechanics'
    ]),
    interviewPrompt: 'What specific computational and gradient limitations of LSTMs motivated Transformers?'
  },
  {
    id: 'gml-05',
    trackId: 'good-ml',
    sortOrder: 5,
    title: 'Transformer Architecture Deep Dive (Build GPT in PyTorch)',
    tier: '40lpa',
    targetHours: 18,
    description: 'Implement scaled dot-product attention, Multi-Head/GQA, RoPE, RMSNorm, SwiGLU, and causal masking from scratch.',
    subtopics: makeSubtopics([
      'Scaled dot-product attention & sqrt(d_k) variance proof',
      'Multi-Head Attention, MQA & Grouped-Query Attention (GQA)',
      'Sinusoidal vs Rotary Position Embeddings (RoPE)',
      'Pre-LN vs Post-LN, RMSNorm, SwiGLU & FlashAttention concept'
    ]),
    interviewPrompt: 'Why do we divide QK^T by sqrt(d_k), and how does RoPE inject relative position?'
  },
  {
    id: 'gml-06',
    trackId: 'good-ml',
    sortOrder: 6,
    title: 'Mixed Precision (BF16/FP16), Gradient Accumulation & Distributed Training',
    tier: '40lpa',
    targetHours: 12,
    description: 'AMP autocast, loss scaling, activation checkpointing, DDP vs FSDP/ZeRO memory math.',
    subtopics: makeSubtopics([
      'FP32 vs FP16 vs BF16 dynamic range & precision',
      'PyTorch AMP autocast & GradScaler',
      'Gradient accumulation & activation checkpointing',
      'Data Parallel (DDP), ZeRO stages & Tensor Parallelism math'
    ]),
    interviewPrompt: 'Calculate the GPU VRAM needed to train a 7B parameter model in BF16 with AdamW.'
  },
  {
    id: 'gml-07',
    trackId: 'good-ml',
    sortOrder: 7,
    title: 'Recommender Systems & Two-Tower Retrieval Architectures',
    tier: '40lpa',
    targetHours: 12,
    description: 'Candidate generation + ranking funnel, Matrix Factorization, Two-Tower neural retrieval + ANN + reranking.',
    subtopics: makeSubtopics([
      'Multi-stage funnel: Retrieval -> Ranking -> Re-ranking',
      'Implicit feedback, BPR loss & negative sampling',
      'Two-Tower architecture & in-batch negatives',
      'Cold-start mitigation & offline/online metrics (NDCG@K)'
    ]),
    interviewPrompt: 'Design a real-time video or job recommendation system for 50M users under 80ms p99.'
  },
  {
    id: 'gml-08',
    trackId: 'good-ml',
    sortOrder: 8,
    title: 'Vision Transformers (ViT) & Multimodal Contrastive Models (CLIP)',
    tier: 'intermediate',
    targetHours: 10,
    description: 'Patch tokenization, InfoNCE contrastive loss, zero-shot image-text retrieval, and VLM projection layers.',
    subtopics: makeSubtopics([
      'ViT patch embeddings & inductive bias vs CNNs',
      'CLIP symmetric cross-entropy / InfoNCE loss',
      'Multimodal embedding search & cross-modal retrieval',
      'VLM architectures (LLaVA projection + visual tokens)'
    ]),
    interviewPrompt: 'How does CLIP align image and text spaces during training, and what limits fine-grained spatial reasoning?'
  },
  {
    id: 'gml-09',
    trackId: 'good-ml',
    sortOrder: 9,
    title: 'MLOps: Experiment Tracking, Model Registry & Reproducibility',
    tier: 'intermediate',
    targetHours: 10,
    description: 'MLflow / Weights & Biases, DVC dataset lineage, deterministic seeds, automated retraining pipelines.',
    subtopics: makeSubtopics([
      'Experiment tracking with MLflow / W&B',
      'Data & artifact versioning with DVC / S3',
      'Model registry staging, promotion & rollback',
      'Automated evaluation gates in CI pipelines'
    ]),
    interviewPrompt: 'How would you trace a production accuracy regression back to the exact data slice and commit?'
  },
  {
    id: 'gml-10',
    trackId: 'good-ml',
    sortOrder: 10,
    title: 'Model Optimization, ONNX, Quantization & Production Monitoring',
    tier: '40lpa',
    targetHours: 10,
    description: 'Exporting PyTorch to ONNX/TensorRT, dynamic batching, PTQ vs QAT, latency profiling & PSI data drift alerts.',
    subtopics: makeSubtopics([
      'ONNX export, graph fusion & ORT benchmarking',
      'Post-training quantization (INT8) vs QAT',
      'Dynamic batching & Triton/FastAPI serving patterns',
      'Data drift (PSI/KS), concept drift & shadow deployments'
    ]),
    interviewPrompt: 'What trade-offs govern dynamic batching max-wait time vs p99 inference latency?'
  },
  {
    id: 'gml-11',
    trackId: 'good-ml',
    sortOrder: 11,
    title: 'End-to-End ML System Design (40+ LPA Case Studies)',
    tier: '40lpa',
    targetHours: 14,
    description: 'Practice structured ML system design: fraud detection, ad click prediction, search ranking, and feed personalization.',
    subtopics: makeSubtopics([
      'Problem framing: business metric -> ML objective',
      'Online vs offline Feature Store architecture (Feast)',
      'Delayed labels, feedback loops & explore-exploit',
      '3 full timed mock ML System Design blueprints'
    ]),
    interviewPrompt: 'Design a real-time UPI/card fraud detection system with <30ms latency and delayed chargeback labels.'
  },
  {
    id: 'gen-01',
    trackId: 'genai-llm',
    sortOrder: 1,
    title: 'LLM Internals: BPE Tokenization, KV Cache & Decoding Math',
    tier: 'foundation',
    targetHours: 10,
    description: 'Byte-pair encoding, prefill vs decode compute/memory bound phases, KV cache size math, temperature/top-p/speculative decoding.',
    subtopics: makeSubtopics([
      'Implement BPE tokenizer & understand token efficiency',
      'Prefill (compute-bound) vs Decode (memory-bandwidth bound)',
      'KV cache VRAM formula & PagedAttention intuition',
      'Temperature, Top-k, Top-p & Speculative Decoding'
    ]),
    interviewPrompt: 'Calculate KV cache memory per token for Llama-3-8B with GQA and explain why decode is memory-bound.'
  },
  {
    id: 'gen-02',
    trackId: 'genai-llm',
    sortOrder: 2,
    title: 'Structured Outputs, Prompt Engineering & Tool/Function Calling',
    tier: 'foundation',
    targetHours: 8,
    description: 'JSON schema constrained decoding, few-shot selection, reliable tool calling contracts & error recovery.',
    subtopics: makeSubtopics([
      'System/developer prompt contracts & instruction hierarchy',
      'JSON Schema / Pydantic structured output guarantees',
      'Function calling loop & deterministic argument validation',
      'Prompt caching & token cost optimization'
    ]),
    interviewPrompt: 'How does grammar/FSM-constrained decoding guarantee 100% valid JSON outputs without retries?'
  },
  {
    id: 'gen-03',
    trackId: 'genai-llm',
    sortOrder: 3,
    title: 'Embeddings & Vector Databases (HNSW, IVF, pgvector, Qdrant)',
    tier: 'intermediate',
    targetHours: 10,
    description: 'Bi-encoders vs Cross-encoders, HNSW graph indexing, quantization (PQ/SQ), metadata pre/post filtering.',
    subtopics: makeSubtopics([
      'Cosine vs dot-product & embedding model selection',
      'ANN indexing: HNSW vs IVF-PQ latency/recall tradeoffs',
      'Production setup with pgvector / Qdrant / FAISS',
      'Pre-filtering vs post-filtering selectivity traps'
    ]),
    interviewPrompt: 'Explain how HNSW achieves sub-linear ANN search and what M and efSearch control.'
  },
  {
    id: 'gen-04',
    trackId: 'genai-llm',
    sortOrder: 4,
    title: 'Production RAG: Chunking, Hybrid Search (BM25 + Dense) & Reranking',
    tier: '40lpa',
    targetHours: 14,
    description: 'Document parsing (tables/PDFs), semantic/hierarchical chunking, Reciprocal Rank Fusion, and Cross-Encoder reranking.',
    subtopics: makeSubtopics([
      'Layout-aware PDF/Markdown parsing & metadata extraction',
      'Fixed, recursive, semantic & parent-child chunking',
      'Hybrid BM25 + Dense retrieval with RRF fusion',
      'Cross-encoder rerankers (Cohere/BGE) & context packing'
    ]),
    interviewPrompt: 'Why does pure dense vector search fail on exact SKUs, error codes, or acronyms, and how do you fix it?'
  },
  {
    id: 'gen-05',
    trackId: 'genai-llm',
    sortOrder: 5,
    title: 'Advanced RAG: Query Transformation, HyDE, Agentic RAG & Citations',
    tier: '40lpa',
    targetHours: 12,
    description: 'Query decomposition, multi-hop retrieval, HyDE, contextual retrieval, GraphRAG basics, and strict inline citations.',
    subtopics: makeSubtopics([
      'Query rewriting, decomposition & step-back prompting',
      'Contextual retrieval & HyDE tradeoffs',
      'Self-RAG / Corrective RAG relevance grading loops',
      'Groundedness enforcement & sentence-level citations'
    ]),
    interviewPrompt: 'Design an Agentic RAG system for multi-document financial reasoning with verifiable citations.'
  },
  {
    id: 'gen-06',
    trackId: 'genai-llm',
    sortOrder: 6,
    title: 'Fine-Tuning LLMs: SFT, LoRA, QLoRA & PEFT Workflows',
    tier: '40lpa',
    targetHours: 14,
    description: 'When to fine-tune vs RAG, LoRA rank/alpha math, 4-bit NF4 QLoRA, dataset curation, and Unsloth/TRL training.',
    subtopics: makeSubtopics([
      'RAG vs Fine-Tuning vs Context Engineering decision matrix',
      'LoRA low-rank decomposition W + BA & target modules',
      'QLoRA NF4 double quantization & paged optimizers',
      'Training run with TRL/Unsloth & merging LoRA adapters'
    ]),
    interviewPrompt: 'Which linear layers should you apply LoRA to, and how do rank r and alpha affect capacity?'
  },
  {
    id: 'gen-07',
    trackId: 'genai-llm',
    sortOrder: 7,
    title: 'Post-Training Alignment: RLHF, PPO, DPO, GRPO & Synthetic Data',
    tier: '40lpa',
    targetHours: 12,
    description: 'Preference datasets, reward modeling, PPO vs Direct Preference Optimization (DPO), GRPO reasoning & distillation.',
    subtopics: makeSubtopics([
      'SFT limits & why preference alignment matters',
      'Reward models & Bradley-Terry preference loss',
      'DPO closed-form derivation & KL penalty beta',
      'Synthetic preference generation & verifiable rewards (GRPO)'
    ]),
    interviewPrompt: 'How does DPO eliminate the separate reward model required in RLHF/PPO?'
  },
  {
    id: 'gen-08',
    trackId: 'genai-llm',
    sortOrder: 8,
    title: 'AI Agents: ReAct, Tool Execution, Memory & Context Engineering',
    tier: '40lpa',
    targetHours: 12,
    description: 'ReAct & Plan-and-Execute patterns, short/long-term episodic memory, context compaction & sandboxed tool execution.',
    subtopics: makeSubtopics([
      'ReAct vs Plan-Execute vs Reflection agent loops',
      'Working memory, context pruning & semantic memory',
      'Retry policies, idempotency & deterministic tool guards',
      'Human-in-the-loop (HITL) approval checkpoints'
    ]),
    interviewPrompt: 'How do you prevent an autonomous agent from entering infinite tool-call loops or blowing token budgets?'
  },
  {
    id: 'gen-09',
    trackId: 'genai-llm',
    sortOrder: 9,
    title: 'Multi-Agent Orchestration & Stateful Workflows (LangGraph)',
    tier: '40lpa',
    targetHours: 12,
    description: 'State graphs, supervisor/worker routing, parallel map-reduce fan-out, checkpointing & streaming agent events.',
    subtopics: makeSubtopics([
      'Typed graph state, conditional edges & reducers',
      'Supervisor, handoff & parallel fan-out topologies',
      'Persistent thread checkpointing & time-travel debug',
      'Streaming intermediate token & tool events to UI'
    ]),
    interviewPrompt: 'When should you build a deterministic workflow graph instead of a free-form multi-agent swarm?'
  },
  {
    id: 'gen-10',
    trackId: 'genai-llm',
    sortOrder: 10,
    title: 'Model Context Protocol (MCP) & Production Tool Integrations',
    tier: '40lpa',
    targetHours: 10,
    description: 'Build MCP servers/clients (Tools, Resources, Prompts), stdio vs Streamable HTTP transports, and auth scopes.',
    subtopics: makeSubtopics([
      'MCP architecture: Hosts, Clients, Servers & capabilities',
      'Implementing custom MCP Tools & Resources in TypeScript/Node',
      'Transport security, least-privilege & input sanitization',
      'Integrating MCP tools into custom agent runtimes'
    ]),
    interviewPrompt: 'What problems does MCP solve compared to ad-hoc hardcoded function schemas?'
  },
  {
    id: 'gen-11',
    trackId: 'genai-llm',
    sortOrder: 11,
    title: 'LLM Evaluation, RAGAS, DeepEval & Automated Regression Suites',
    tier: '40lpa',
    targetHours: 12,
    description: 'Golden datasets, retrieval metrics (Context Recall/Precision), generation Faithfulness, and LLM-as-a-Judge bias mitigation.',
    subtopics: makeSubtopics([
      'Building curated golden eval sets from production failures',
      'Retrieval metrics: Recall@K, MRR, NDCG & Context Precision',
      'Generation metrics: Faithfulness & Answer Relevance',
      'LLM-as-a-Judge calibration, pairwise bias & CI gating'
    ]),
    interviewPrompt: 'How do you validate that an LLM-as-a-Judge evaluator correlates with human experts?'
  },
  {
    id: 'gen-12',
    trackId: 'genai-llm',
    sortOrder: 12,
    title: 'LLM Guardrails, Security, Prompt Injection Defense & Cost Control',
    tier: '40lpa',
    targetHours: 10,
    description: 'Indirect prompt injection defense, PII redaction, semantic caching, model routing (tiering) & observability.',
    subtopics: makeSubtopics([
      'Direct & indirect prompt injection attack vectors',
      'Input/output guardrails, PII redaction & policy checks',
      'Semantic caching & cascade routing (small -> frontier LLM)',
      'Tracing spans, TTFT/TPOT telemetry & cost attribution'
    ]),
    interviewPrompt: 'How do you defend a RAG agent against indirect prompt injection hidden inside retrieved documents?'
  },
  {
    id: 'gen-13',
    trackId: 'genai-llm',
    sortOrder: 13,
    title: 'LLM Serving at Scale: vLLM, Continuous Batching & Quantization',
    tier: '40lpa',
    targetHours: 12,
    description: 'Continuous iteration-level batching, PagedAttention, AWQ/GPTQ/FP8/GGUF, TTFT vs ITL SLA tuning.',
    subtopics: makeSubtopics([
      'Static vs continuous batching & chunked prefill',
      'PagedAttention block tables & prefix caching',
      'Quantization comparison: AWQ, GPTQ, FP8 & GGUF',
      'Load testing TTFT, TPOT & throughput under concurrency'
    ]),
    interviewPrompt: 'Explain how PagedAttention eliminates KV cache memory fragmentation and enables prefix sharing.'
  },
  {
    id: 'web-01',
    trackId: 'webd',
    sortOrder: 1,
    title: 'Modern HTML5, Semantic Accessibility & CSS Grid/Flexbox Systems',
    tier: 'foundation',
    targetHours: 8,
    description: 'Responsive layouts, CSS custom properties, fluid typography, container queries, and clean UI craft.',
    subtopics: makeSubtopics([
      'Semantic landmarks, ARIA roles & keyboard navigation',
      'CSS Grid 2D layouts, Flexbox & responsive breakpoints',
      'Design tokens, dark mode theming & micro-animations',
      'Tailwind / modular CSS architecture patterns'
    ]),
    interviewPrompt: 'How do CSS stacking contexts, z-index, and layout reflow impact rendering performance?'
  },
  {
    id: 'web-02',
    trackId: 'webd',
    sortOrder: 2,
    title: 'JavaScript Internals: Event Loop, Closures, Promises & Streams',
    tier: 'foundation',
    targetHours: 10,
    description: 'Microtask vs macrotask queues, closures, prototypes, AbortController, ReadableStream & Fetch streaming.',
    subtopics: makeSubtopics([
      'Call stack, microtasks, macrotasks & rAF scheduling',
      'Closures, lexical scope, this binding & memory leaks',
      'Promises, async/await concurrency & AbortController',
      'ReadableStream / TextDecoder for token streaming'
    ]),
    interviewPrompt: 'Trace execution order across sync code, setTimeout, Promise.then, and requestAnimationFrame.'
  },
  {
    id: 'web-03',
    trackId: 'webd',
    sortOrder: 3,
    title: 'TypeScript Mastery: Generics, Discriminated Unions & Zod',
    tier: 'intermediate',
    targetHours: 9,
    description: 'Type narrowing, generics, mapped/conditional types, end-to-end API contract validation with Zod.',
    subtopics: makeSubtopics([
      'Strict mode, unknown vs any & type narrowing',
      'Generics, utility types & discriminated unions',
      'Mapped & template literal types',
      'Runtime schema validation & inference with Zod'
    ]),
    interviewPrompt: 'How do discriminated unions make exhaustive state handling safer in React reducers and APIs?'
  },
  {
    id: 'web-04',
    trackId: 'webd',
    sortOrder: 4,
    title: 'React 19 & Next.js App Router (RSC, Streaming SSR & Caching)',
    tier: '40lpa',
    targetHours: 14,
    description: 'React rendering lifecycle, Server vs Client Components, Suspense streaming, Server Actions & Next.js caching layers.',
    subtopics: makeSubtopics([
      'Reconciliation, keys, memoization & avoiding stale closures',
      'Custom hooks, useRef, useReducer & Context patterns',
      'Next.js App Router, RSC boundaries & Suspense streaming',
      'Route caching, revalidation & Core Web Vitals optimization'
    ]),
    interviewPrompt: 'Explain the boundary rules between React Server Components and Client Components.'
  },
  {
    id: 'web-05',
    trackId: 'webd',
    sortOrder: 5,
    title: 'Frontend State, Data Fetching (TanStack Query) & Performance',
    tier: 'intermediate',
    targetHours: 10,
    description: 'Server vs client state separation, optimistic updates, virtualization, code splitting & bundle analysis.',
    subtopics: makeSubtopics([
      'TanStack Query caching, staleTime & optimistic UI',
      'Zustand / URL state vs React Context re-render traps',
      'List virtualization & lazy-loaded route splitting',
      'Chrome DevTools Flamegraph & CLS/LCP/INP tuning'
    ]),
    interviewPrompt: 'How would you optimize a dashboard rendering 10,000 live updating telemetry rows?'
  },
  {
    id: 'web-06',
    trackId: 'webd',
    sortOrder: 6,
    title: 'Backend Engineering: Node.js/Express & Python FastAPI APIs',
    tier: 'intermediate',
    targetHours: 12,
    description: 'Clean REST design, middleware, Server-Sent Events (SSE), WebSockets, async concurrency & structured logging.',
    subtopics: makeSubtopics([
      'REST conventions, pagination, idempotency & error envelopes',
      'SSE vs WebSockets for real-time AI streaming',
      'Node.js worker threads / FastAPI async event loop',
      'Structured logs, health checks & graceful shutdown'
    ]),
    interviewPrompt: 'Why is SSE often preferred over WebSockets for LLM token streaming in web apps?'
  },
  {
    id: 'web-07',
    trackId: 'webd',
    sortOrder: 7,
    title: 'Databases: PostgreSQL Indexing, Transactions, Redis & pgvector',
    tier: '40lpa',
    targetHours: 12,
    description: 'B-Tree & GIN indexes, EXPLAIN ANALYZE, ACID isolation levels, Redis caching/rate limiting, and hybrid SQL + vector queries.',
    subtopics: makeSubtopics([
      'Schema normalization, foreign keys & composite B-Tree indexes',
      'Reading EXPLAIN ANALYZE & fixing N+1 queries',
      'Transactions, isolation levels & optimistic locking',
      'Redis cache-aside, TTL strategies & pgvector HNSW'
    ]),
    interviewPrompt: 'How does MVCC work in PostgreSQL, and when do you need SELECT FOR UPDATE?'
  },
  {
    id: 'web-08',
    trackId: 'webd',
    sortOrder: 8,
    title: 'Auth, Web Security & Multi-Tenant API Protection',
    tier: 'intermediate',
    targetHours: 8,
    description: 'JWT vs HttpOnly sessions, OAuth2/PKCE, RBAC, XSS/CSRF/SQLi defense, token-bucket rate limiting.',
    subtopics: makeSubtopics([
      'Password hashing (Argon2/bcrypt) & HttpOnly secure cookies',
      'OAuth 2.1 + OIDC flow & refresh token rotation',
      'XSS, CSRF, SSRF & SQL injection mitigations',
      'Per-user & per-API-key Redis rate limiting'
    ]),
    interviewPrompt: 'Compare storing auth tokens in HttpOnly cookies vs localStorage against XSS and CSRF.'
  },
  {
    id: 'web-09',
    trackId: 'webd',
    sortOrder: 9,
    title: 'Full-Stack AI App Architecture (Streaming UI, Queues & Billing)',
    tier: '40lpa',
    targetHours: 12,
    description: 'End-to-end streaming chat/agent backend, BullMQ/Redis async ingestion workers, citations UI & token metering.',
    subtopics: makeSubtopics([
      'Streaming structured tokens + tool status events via SSE',
      'Background document ingestion & embedding worker queues',
      'Token accounting, quota guards & multi-provider failover',
      'Interactive artifact/citation UX in React'
    ]),
    interviewPrompt: 'Architect a multi-tenant RAG SaaS that ingests 10GB PDFs asynchronously without blocking API requests.'
  },
  {
    id: 'web-10',
    trackId: 'webd',
    sortOrder: 10,
    title: 'Docker, CI/CD, Cloud Deployment & Production Observability',
    tier: 'intermediate',
    targetHours: 9,
    description: 'Multi-stage Dockerfiles, Docker Compose, reverse proxy/TLS, GitHub Actions CI, OpenTelemetry & Sentry.',
    subtopics: makeSubtopics([
      'Multi-stage slim Docker builds & Compose orchestration',
      'GitHub Actions lint/test/build/deploy pipelines',
      'Reverse proxy (Nginx/Caddy), TLS & env secret hygiene',
      'Metrics, traces, alerts & zero-downtime rollouts'
    ]),
    interviewPrompt: 'How do you shrink a Node + Python AI Docker image from 4GB down to under 500MB?'
  }
];

export const SEED_PROJECTS = [
  {
    id: 'proj-01',
    title: 'Hybrid Agentic RAG Workbench + Automated RAGAS Eval Suite',
    tracks: ['genai-llm', 'webd'],
    tier: '40lpa',
    status: 'planned',
    progress: 0,
    repoUrl: '',
    demoUrl: '',
    architectureNotes: 'Next.js/React streaming SSE frontend + Node/FastAPI hybrid BM25 + pgvector/Qdrant retrieval + Cross-Encoder reranking + LangGraph citation agent + CI RAGAS evaluation harness.',
    checklist: [
      { id: 'p1-1', label: 'Hybrid BM25 + Dense Vector search with RRF', done: false },
      { id: 'p1-2', label: 'Cross-encoder reranking & inline citation links', done: false },
      { id: 'p1-3', label: 'Streaming SSE tool-call trace in Web UI', done: false },
      { id: 'p1-4', label: '50+ golden Q&A pairs benchmarked with RAGAS/DeepEval', done: false },
      { id: 'p1-5', label: 'Deployed live demo + README architecture diagram', done: false }
    ],
    loggedMs: 0
  },
  {
    id: 'proj-02',
    title: 'QLoRA Domain Fine-Tuned LLM + vLLM Quantized Inference Telemetry',
    tracks: ['good-ml', 'genai-llm'],
    tier: '40lpa',
    status: 'planned',
    progress: 0,
    repoUrl: '',
    demoUrl: '',
    architectureNotes: 'Curate synthetic & domain instruction dataset, fine-tune 7B/8B open-weights LLM with QLoRA + DPO alignment, benchmark AWQ/FP8 on vLLM (TTFT/TPOT), and build live comparison dashboard.',
    checklist: [
      { id: 'p2-1', label: 'Curate 5k+ high-quality SFT + DPO preference pairs', done: false },
      { id: 'p2-2', label: 'Train QLoRA adapter & track loss/evals in W&B', done: false },
      { id: 'p2-3', label: 'Compare base vs fine-tuned vs frontier LLM win-rate', done: false },
      { id: 'p2-4', label: 'Benchmark vLLM throughput, TTFT & KV cache usage', done: false }
    ],
    loggedMs: 0
  },
  {
    id: 'proj-03',
    title: 'Real-Time Two-Tower Recommender + Tabular Feature Store Engine',
    tracks: ['basic-ml', 'good-ml', 'webd'],
    tier: '40lpa',
    status: 'planned',
    progress: 0,
    repoUrl: '',
    demoUrl: '',
    architectureNotes: 'PyTorch Two-Tower candidate retrieval + FAISS ANN index + LightGBM/XGBoost second-stage ranker + Redis online feature store + sub-50ms FastAPI serving & monitoring UI.',
    checklist: [
      { id: 'p3-1', label: 'Train Two-Tower retrieval embeddings with in-batch negatives', done: false },
      { id: 'p3-2', label: 'Train LightGBM ranker optimizing NDCG@10', done: false },
      { id: 'p3-3', label: 'Sub-50ms p99 FastAPI + Redis online feature lookup', done: false },
      { id: 'p3-4', label: 'Interactive web UI showing retrieval vs ranked scores & drift', done: false }
    ],
    loggedMs: 0
  },
  {
    id: 'proj-04',
    title: 'APEX 40+ Personal AI Placement OS (Full-Stack + MCP)',
    tracks: ['webd', 'genai-llm'],
    tier: 'intermediate',
    status: 'in_progress',
    progress: 50,
    repoUrl: '',
    demoUrl: '',
    architectureNotes: 'High-precision millisecond placement telemetry dashboard with SQLite persistence, Gemini/OpenAI planner integration, and Striver-style curriculum checklist.',
    checklist: [
      { id: 'p4-1', label: 'Millisecond countdown & live focus stopwatch', done: true },
      { id: 'p4-2', label: 'Striver-style DSA/ML/GenAI/WebD checklist sheets', done: true },
      { id: 'p4-3', label: 'AI study plan generator + action queue sync', done: false },
      { id: 'p4-4', label: 'Custom portfolio & mock interview logs', done: false }
    ],
    loggedMs: 0
  }
];

export const SEED_TASKS = [
  {
    id: 'task-seed-1',
    title: 'Striver Step 3 Arrays: Kadane + Dutch National Flag + Merge Intervals',
    trackId: 'dsa-sys',
    moduleId: 'dsa-02',
    plannedMinutes: 60,
    priority: 'high',
    status: 'pending',
    source: 'curriculum'
  },
  {
    id: 'task-seed-2',
    title: 'Basic ML: Derive MLE vs MAP & L2 Gaussian Prior',
    trackId: 'basic-ml',
    moduleId: 'bml-01',
    plannedMinutes: 60,
    priority: 'high',
    status: 'pending',
    source: 'curriculum'
  },
  {
    id: 'task-seed-3',
    title: 'Good ML: Implement Scaled Dot-Product & Multi-Head Attention in PyTorch',
    trackId: 'good-ml',
    moduleId: 'gml-05',
    plannedMinutes: 90,
    priority: 'high',
    status: 'pending',
    source: 'curriculum'
  },
  {
    id: 'task-seed-4',
    title: 'GenAI & LLMs: Build Hybrid BM25 + Dense Vector Retriever prototype',
    trackId: 'genai-llm',
    moduleId: 'gen-04',
    plannedMinutes: 90,
    priority: 'high',
    status: 'pending',
    source: 'curriculum'
  },
  {
    id: 'task-seed-5',
    title: 'WebD: Practice SSE token streaming + AbortController in React/Node',
    trackId: 'webd',
    moduleId: 'web-06',
    plannedMinutes: 60,
    priority: 'medium',
    status: 'pending',
    source: 'curriculum'
  }
];
