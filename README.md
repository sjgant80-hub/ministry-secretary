**Live: https://sjgant80-hub.github.io/ministry-secretary/**

# The Secretary

A router asks one AI and trusts it. A ministry asks the room, keeps an answer only when two houses give it, and says
so when it cannot tell. This is the third build of the Ministry of Minds, and its question is plain: with the same AI
models and the same questions, is a ministry of minds better than a mixture of experts?

| | |
| --- | --- |
| **7 of 9** | tests passed on 570 fresh questions, asked after the seal; S1, S9 failed and stay on the page, in red ([CLAIMS.md](CLAIMS.md)) |
| **54 against 207** | wrong answers handed over as fact: the Ministry, then a router, with the same 6 models on the same questions |
| **174 / 174** | planted bugs caught in the gated code: the Secretary's rule, the claims, the scorecard, the dealer of fresh questions and the genome cell ([the record](data/gates.json)) |

## What the sealed sitting showed

A router handed over 207 wrong answers as if they were facts. The Ministry handed over 54, and said "I can't tell" on 198 of the 570 questions. Made to answer every question, it knew about as much as the best mixture, not more: 371 right against 370, and the test asks for one point more. Its kept answers were right more often than the surest answers of a weighted vote that is allowed to stay quiet: 318 of 372 against 307. Adding the newest house raised the Ministry's score by 38 and the best mixture's by 44: it did not help the Ministry more. It costs more: 6 model calls a question, against one.

- **S1 · It knows more: FAIL.** Made to answer all 570 questions, the Ministry was right on 371; the router on 363, the router with hindsight on 370, the weighted vote on 360.
- **S2 · It is wrong far less: pass.** The Ministry handed over 54 wrong answers; the router 207, the router with hindsight 200, the weighted vote 210.
- **S3 · It still answers most: pass.** The Ministry kept an answer on 372 of 570 questions (65.3%) and said it could not tell on 198.
- **S4 · It scores more when mistakes count: pass.** One point for a right answer, one taken away for a wrong one: the Ministry scored 264; the router 156, the router with hindsight 170, the weighted vote 150.
- **S5 · More houses, more sure: pass.** Of the answers the Ministry kept: 2 houses gave 71, and 48 of them were right (67.6%); 3 houses gave 122, and 104 of them were right (85.2%); 4 houses gave 179, and 166 of them were right (92.7%).
- **S6 · Better than a mixture that may stay quiet: pass.** Of the 372 answers the Ministry kept, 318 were right; of the weighted vote's 372 surest answers, 307 were right.
- **S7 · One bad expert does not sink it: pass.** 114 wrong answers were planted in the lead's place; a router hands over all 114; the Ministry kept 2 (1.8%).
- **S8 · Kept apart: pass.** 0 fresh questions were in the survey the gate learned from; 0 were in the dev sitting; 0 models changed between the sittings.
- **S9 · A new house helps it more: FAIL.** One point for a right answer, one taken away for a wrong one: with the newest house the Ministry scored 264, and without it 226; the best mixture scored 170 with it, and 126 without it.

Every answer of the sitting is in [data/run.json](data/run.json), made under the seal in [SEAL.json](SEAL.json). The
live page works each verdict out again in your browser.

## Where it stands

- **Written down first:** the nine claims and exactly how each is counted, sealed before any fresh question was asked.
- **Built:** the rule ([src/secretary.mjs](src/secretary.mjs)). It runs in your browser on the live page: type what
  four AIs of three houses say, and see what is kept.
  - One AI leads: the one a router would pick. Every AI answers alone, and none sees what another said.
  - The lead's answer is kept only when one more house gave it too. With it goes how many houses gave it.
  - Otherwise the question is flagged: the Ministry says it cannot tell.
- **The room:** six AI models of four houses, from three makers (Meta, Alibaba and Google), all on one laptop. Every
  sitting is heard twice: by the whole room, and without its newest house, to show what an independent voice adds.
- **The scorecard:** "better than a mixture of experts" is not one number, so the page shows every count side by
  side: right answers, how often its answers are right, answers given, the score when mistakes count, wrong answers,
  model calls and model time. The Ministry loses on answers given and on cost, and the page says so.
- **The dev sitting (never a claim):** the first trial's 600 questions, read on 1 December 2026 to settle the rule and
  the pass marks. Its numbers are at the end of [CLAIMS.md](CLAIMS.md).
- **Tried and taken out:** a second round, in which every AI was shown the answers given and picked one. On the dev
  sitting the answers it kept were right about one time in three, so the rule now uses only answers given alone. The
  record is kept: [data/tried.json](data/tried.json), and the code that held it is [bench/tried.mjs](bench/tried.mjs).
- **Not claimed:** anything about the mixture-of-experts layers inside one big model. The three mixtures here pick or
  weigh whole models. Nor that agreement is truth: two houses can share a mistake, and those are counted.

## Run it yourself

```
node --test test/*.test.mjs     # the tests, the page build, the house standard
node scripts/make-page.mjs      # build index.html from page/ and the kernels
node scripts/seal.mjs --check   # every sealed file still has the bytes the seal froze
```

<details><summary>How it is built</summary>

Built from [the house standard](https://github.com/sjgant80-hub/house-standard): a crystal hero, receipts, a stack,
a glass that runs on your device, and limits one click away. Claims are registered in [CLAIMS.md](CLAIMS.md) before
the sealed sitting, a seal freezes everything that can change a result (the kernels, the claims, the copied-in law
and Chamber rule, the room and its prompt, the sitting's own code, the survey), every kernel is mutation-gated, and
the page works out every number again in your browser.

The facts are the relations set of Hernandez et al., "Linearity of Relation Decoding in Transformer Language Models"
(github.com/evandez/relations, MIT licence). It is not copied into this repository:
`vendor/constitution/raw-manifest.json` names its commit and the SHA-256 of each file.

</details>

MIT licence (holder Simon Gant). Built by Kar. Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).

Powered by the Konomi architecture, created by Thomas Frumkin.
