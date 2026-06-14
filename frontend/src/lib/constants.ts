export const DW_SOURCES = [
  { id: 'arxiv', label: 'arXiv', icon: '📄' },
  { id: 'github', label: 'GitHub Releases', icon: '⚙️' },
  { id: 'hn', label: 'Hacker News', icon: '🔶' },
  { id: 'devto', label: 'Dev.to / Hashnode', icon: '✍️' },
  { id: 'reddit', label: 'Reddit (r/MachineLearning, etc.)', icon: '💬' },
  { id: 'blogs', label: 'Tech org blogs (Cloudflare, etc.)', icon: '📝' },
];

export const DW_NICHES = [
  'LLM inference & optimization', 'Security & vulnerability research',
  'Rust / systems programming', 'Platform engineering & eBPF',
  'WebAssembly runtimes', 'On-device / edge ML',
  'Distributed systems', 'Compilers & language tooling',
  'Kubernetes & cloud-native', 'Database internals',
];

export const DW_TECHNOLOGIES = [
  'PyTorch', 'CUDA', 'vLLM', 'llama.cpp', 'Rust', 'eBPF', 'WASM',
  'Kubernetes', 'Postgres', 'Redis', 'Linux kernel', 'LLVM', 'Triton',
  'OpenAI API', 'Anthropic API', 'TensorRT', 'ONNX', 'MLX',
];

export const DW_NOISE_FILTERS = [
  'Beginner tutorials', 'Marketing / product announcements',
  'Competing domains (unrelated fields)', 'Opinion pieces without data',
  'Paywalled content', 'Reposts / duplicate coverage',
  'Funding news', 'Job postings',
];

export interface FeedItem {
  id: number;
  title: string;
  source: string;
  sourceId: string;
  url: string;
  date: string;
  relevance: number;
  type: 'paper' | 'release' | 'discussion' | 'post';
  summary: string;
  tags: string[];
  inDigest: boolean;
  heroItem: boolean;
}

export interface DigestData {
  week: string;
  weekShort: string;
  subject: string;
  opening: string;
  items: FeedItem[];
  heroId: number;
  filteredCount: number;
  filteredReason: string;
  sentAt: string;
}

export interface Profile {
  focusArea: string;
  technologies: string[];
  sources: string[];
  noiseFilters: string[];
  subscription: 'free' | 'pro' | 'team';
}

export const DW_FEED_ITEMS: FeedItem[] = [
  { id: 1, title: 'FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision', source: 'arXiv', sourceId: 'arxiv', url: '#', date: 'Apr 22, 2026', relevance: 98, type: 'paper', summary: 'Introduces FA3, achieving 1.5–2× speedup over FA2 on H100 GPUs by exploiting asynchrony between Tensor Cores and TMA. Key finding: overlapping softmax with GEMM unlocks near-peak FP8 utilization. Directly applicable to anyone running custom attention kernels for inference optimization.', tags: ['LLM inference', 'CUDA', 'attention'], inDigest: true, heroItem: true },
  { id: 2, title: 'vLLM v0.8.0: Chunked prefill GA, speculative decoding improvements', source: 'GitHub', sourceId: 'github', url: '#', date: 'Apr 21, 2026', relevance: 95, type: 'release', summary: 'vLLM v0.8.0 promotes chunked prefill to generally available, reducing P99 TTFT by ~40% in production workloads. Speculative decoding now supports Medusa heads natively. Breaking: removed deprecated AsyncLLMEngine in favor of AsyncEngineClient.', tags: ['vLLM', 'inference', 'release'], inDigest: true, heroItem: false },
  { id: 3, title: 'The hidden cost of KV cache eviction in long-context inference', source: 'HN', sourceId: 'hn', url: '#', date: 'Apr 21, 2026', relevance: 91, type: 'discussion', summary: "HN thread sparked by a Cloudflare Workers AI post measuring 3× latency regression when KV cache pressure forces eviction mid-sequence. Top comment thread surfaces StreamingLLM's sink token approach as underused mitigation. Practical for anyone serving >32k context in production.", tags: ['KV cache', 'long context', 'inference'], inDigest: true, heroItem: false },
  { id: 4, title: 'llama.cpp adds native Metal Performance Shaders backend', source: 'GitHub', sourceId: 'github', url: '#', date: 'Apr 20, 2026', relevance: 88, type: 'release', summary: 'New MPS backend in llama.cpp achieves 40% faster token generation vs the previous Metal backend on M3 Pro. Implementation uses MPS matrix ops directly, bypassing intermediate buffers. Key for on-device inference work on Apple Silicon.', tags: ['llama.cpp', 'on-device', 'Apple Silicon'], inDigest: true, heroItem: false },
  { id: 5, title: 'Continuous batching is not free: scheduling overhead at >1000 req/s', source: 'Dev.to', sourceId: 'devto', url: '#', date: 'Apr 20, 2026', relevance: 82, type: 'post', summary: 'Detailed post from an ML platform team measuring scheduler CPU overhead at high request rates. Continuous batching adds 8–12ms scheduling latency per batch when routing queue depth exceeds ~500. Author proposes hybrid static/dynamic batching for bursty workloads.', tags: ['batching', 'throughput', 'production'], inDigest: false, heroItem: false },
  { id: 6, title: 'SGLang: Structured Generation Language for LLMs — v0.3 release', source: 'GitHub', sourceId: 'github', url: '#', date: 'Apr 19, 2026', relevance: 79, type: 'release', summary: 'SGLang v0.3 adds RadixAttention for KV cache reuse across requests, showing 3–5× cache hit rate improvement on multi-turn workloads. New constraint decoding engine supports JSON/regex natively without post-processing.', tags: ['SGLang', 'structured output', 'KV reuse'], inDigest: false, heroItem: false },
  { id: 7, title: 'Measuring inference throughput: the metrics that actually matter', source: 'Cloudflare Blog', sourceId: 'blogs', url: '#', date: 'Apr 19, 2026', relevance: 74, type: 'post', summary: 'Cloudflare Workers AI team publishes methodology for measuring LLM serving quality. Argues TTFT and TBT are more user-meaningful than throughput tokens/s. Proposes P50/P95/P99 latency breakdown under sustained load as the correct benchmark.', tags: ['benchmarking', 'metrics', 'production'], inDigest: false, heroItem: false },
  { id: 8, title: 'MLA (Multi-head Latent Attention) in DeepSeek-V3: technical deep-dive', source: 'arXiv', sourceId: 'arxiv', url: '#', date: 'Apr 18, 2026', relevance: 70, type: 'paper', summary: "Analysis of DeepSeek-V3's MLA mechanism showing 5–13× KV cache compression vs MHA. The low-rank joint compression of keys and values is the key innovation. Paper provides implementation details useful for anyone building custom attention variants.", tags: ['attention', 'MLA', 'DeepSeek'], inDigest: false, heroItem: false },
];

export const DW_DIGESTS: DigestData[] = [
  { week: 'Week of April 20, 2026', weekShort: 'Apr 20', subject: 'FlashAttention-3 lands, vLLM 0.8 ships, and KV cache eviction is your new bottleneck', opening: 'This was a heavy week for inference infrastructure. Three independent releases pushed toward the same insight: the bottleneck in production LLM serving has shifted from raw compute to memory management — specifically, how you handle KV cache under pressure. FA3, vLLM 0.8, and the HN thread on eviction costs all converge here.', items: DW_FEED_ITEMS.filter(i => i.inDigest), heroId: 1, filteredCount: 24, filteredReason: 'Filtered: 18 beginner tutorials, 4 unrelated domain items, 2 duplicates.', sentAt: 'Sun Apr 20 at 8:02 AM' },
  { week: 'Week of April 13, 2026', weekShort: 'Apr 13', subject: 'Speculative decoding at scale, Triton 3.1, and why your CUDA graphs are leaking memory', opening: 'Speculative decoding matured significantly this week — three papers and two framework releases all advancing it in complementary directions. Meanwhile, a low-profile Triton 3.1 release quietly fixed the memory leak in CUDA graph capture that has been biting production deployments since January.', items: DW_FEED_ITEMS.slice(3, 7), heroId: 4, filteredCount: 31, filteredReason: 'Filtered: 22 beginner tutorials, 6 marketing posts, 3 duplicates.', sentAt: 'Sun Apr 13 at 8:01 AM' },
];

export const DW_PROFILE: Profile = {
  focusArea: 'LLM inference & optimization',
  technologies: ['PyTorch', 'CUDA', 'vLLM', 'llama.cpp', 'Triton'],
  sources: ['arxiv', 'github', 'hn', 'blogs'],
  noiseFilters: ['Beginner tutorials', 'Marketing / product announcements', 'Funding news'],
  subscription: 'pro',
};
