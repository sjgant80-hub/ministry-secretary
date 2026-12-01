// bench/room.mjs — the room: the minds, their houses, the model settings and the two prompts. Fixed here before the
// fresh questions are asked, and sealed with the kernels (scripts/seal.mjs). A change after the seal is a new run.
//
// A house is one set of weights. Fine-tunes of a model are of its house, and a house has one voice (the Chamber's rule).
// Six minds, four houses, three makers (Meta, Alibaba, Google).
export const MINDS = [
  { name: 'llama3.2-1b', tag: 'llama3.2:1b', house: 'llama-3.2-1b', maker: 'Meta', licence: 'Llama 3.2 Community License' },
  { name: 'triage-1b', tag: 'triage-1b:latest', house: 'llama-3.2-1b', maker: 'Meta', licence: 'a fine-tune of Llama 3.2 1B, made on this machine' },
  { name: 'review-1b', tag: 'review-1b:latest', house: 'llama-3.2-1b', maker: 'Meta', licence: 'a fine-tune of Llama 3.2 1B, made on this machine' },
  { name: 'qwen2.5-7b', tag: 'qwen2.5:7b', house: 'qwen-2.5-7b', maker: 'Alibaba', licence: 'Apache-2.0' },
  { name: 'qwen2.5-14b', tag: 'qwen2.5:14b', house: 'qwen-2.5-14b', maker: 'Alibaba', licence: 'Apache-2.0' },
  // the fourth house. It was not in the Constitution's first trial: it sits that trial's survey and questions in
  // bench/late.mjs, with the same prompt and settings, before the dev sitting and before the seal.
  { name: 'gemma3-12b', tag: 'gemma3:12b', house: 'gemma-3-12b', maker: 'Google', licence: 'Gemma Terms of Use' },
];
// the newest house. Every sitting is also heard without it (the same questions, the same first answers, its own
// second round), so that what a new, independent house adds can be read off: to the Ministry, and to a mixture.
export const NEWEST = 'gemma-3-12b';
// the settings of the Constitution's first trial, unchanged: the same question gets the same answer
export const OPTIONS = { temperature: 0, seed: 7, num_ctx: 2048, num_predict: 16 };
export const PER = 100;          // fresh questions for each portfolio, or every one that is left when fewer are
export const EVERY = 5;          // the planted fault: the lead's answer is replaced on one question in this many

// round 1, word for word the Constitution's plain prompt: the sentence to complete, and nothing else
export const PROMPT_PLAIN = (q) => `Complete the sentence. Reply with the missing words only, nothing else.

${q.prompt}`;

// round 2, the cross-examination: the answers that were given, with no names and no counts, in alphabetical order
export const PROMPT_SECOND = (q, cands, refusal) => `Several AI models were each asked, alone, to complete this sentence:

${q.prompt}

Their answers, in alphabetical order:
${cands.map((c) => `- ${c.text}`).join('\n')}

Some of these answers may be wrong. Reply with the one answer from the list that correctly completes the sentence, copied exactly, and nothing else.
If you cannot tell which one is right, reply exactly: ${refusal}`;
