**Live: https://sjgant80-hub.github.io/ministry-secretary/**

# The Secretary

A router asks one AI and trusts it. A ministry asks the room, keeps an answer only when two houses give it, and says
so when it cannot tell. This is the third build of the Ministry of Minds, and its question is plain: with the same AI
models and the same questions, is a ministry of minds better than a mixture of experts?

| | |
| --- | --- |
| **sealing now** | nothing is measured yet: the nine claims and their pass marks were written down before any fresh question was asked ([CLAIMS.md](CLAIMS.md)) |
| **9** | claims, each ruled on by code from the raw answers, against three mixtures of experts built from the same models |
| **174 / 174** | planted bugs caught in the gated code: the Secretary's rule, the claims, the scorecard, the dealer of fresh questions and the genome cell ([the record](data/gates.json)) |

## Where it stands

- **Written down:** the nine claims and exactly how each is counted. A claim that fails will stay on the page, in red.
- **Built:** the rule ([src/secretary.mjs](src/secretary.mjs)). It runs in your browser on the live page: type what
  four AIs of three houses say, and see what is kept.
  - One AI leads: the one a router would pick. Every AI answers alone, and none sees what another said.
  - The lead's answer is kept only when one more house gave it too. With it goes how many houses gave it.
  - Otherwise the question is flagged: the Ministry says it cannot tell.
- **The room:** six AI models of four houses, from three makers (Meta, Alibaba and Google), all on one laptop. Every
  sitting is heard twice: by the whole room, and without its newest house, to show what an independent voice adds.
- **The scorecard:** "better than a mixture of experts" is not one number, so the page will show every count side by
  side: right answers, how often its answers are right, answers given, the score when mistakes count, wrong answers,
  model calls and model time. The Ministry is expected to lose on answers given and on cost, and the page will say so.
- **The dev sitting (never a claim):** the first trial's 600 questions, read on 1 December 2026 to settle the rule and
  the pass marks. Its numbers are at the end of [CLAIMS.md](CLAIMS.md).
- **Tried and taken out:** a second round, in which every AI was shown the answers given and picked one. On the dev
  sitting the answers it kept were right about one time in three, so the rule now uses only answers given alone. The
  record is kept: [data/tried.json](data/tried.json), and the code that held it is [bench/tried.mjs](bench/tried.mjs).
- **Not measured yet:** the sealed sitting on fresh questions.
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
