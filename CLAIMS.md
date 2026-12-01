# The Secretary: the claims, registered before any fresh question was asked

This file and `src/claims.mjs` were committed before any AI model was asked a single question of the sealed sitting.
The verdicts are worked out by `src/claims.mjs` from the recorded sitting (`data/run.json`), and the bars in that file
are the bars below, word for word. A claim that fails stays on the page, failed, in red. No bar is moved after the
sitting. A claim with too few cases to rule on stays "not ruled on": it is never counted as passed. Before the sealed
sitting, `SEAL.json` freezes every file that can change a result, and the sitting will not start without it.

**Until the seal, this is a draft.** While there is no `SEAL.json` in this repository, the dev sitting is still being
held, and the rule and the pass marks here may still change. Every change is in this file's history. From the seal on,
nothing here changes.

## The question

A **mixture of experts** has a router. For each question it picks the one expert it thinks is best, and hands over
that expert's answer. It trusts the pick, and it always answers.

A **ministry of minds** asks the room. Is that better, with the same minds, on the same questions?

The Secretary is the third build of the Ministry of Minds. Its law is the Constitution
([ministry-constitution](https://github.com/sjgant80-hub/ministry-constitution)) and its hearing is the Chamber's
([ministry-chamber](https://github.com/sjgant80-hub/ministry-chamber)). Both are copied in byte for byte
(`vendor/PROVENANCE.json`), and every answer here is read by their rules.

## The rule (`src/secretary.mjs`)

1. **The lead.** For each question the Secretary names a lead: the mind with the most right answers on the survey in
   that question's portfolio. This is exactly the expert a router would pick.
2. **Round 1.** Every mind answers alone. The answer is **kept** when the Chamber bonds it (two houses give it, and
   more houses than give any other answer) **and** it is the lead's own answer.
3. **Round 2, the cross-examination.** Otherwise every mind is shown the answers that were given: no names, no counts,
   in alphabetical order. Each picks one, or says the law's words for not knowing ("I can't tell"). The pick is
   **kept** when the Chamber bonds it and it is the lead's pick.
4. **Flagged.** Otherwise the Ministry says it cannot tell.

A fact needs the lead and one more house. The lead alone cannot make one, and the room cannot make one against it.
A house is one set of weights: fine-tunes of a model are of its house, and a house has one voice.

**Made to answer.** A mixture always answers, so for a like-for-like count the Ministry is also made to answer every
question: the kept answer; else the lead's pick in round 2; else the lead's own first answer.

## The room (`bench/room.mjs`)

Six minds of four houses, from three makers. All run on one laptop, and nothing leaves it.

- **llama-3.2-1b** (Meta): Llama 3.2 1B, and two fine-tunes of it made on this machine. Three minds, one house, one voice.
- **qwen-2.5-7b** (Alibaba): Qwen 2.5 7B.
- **qwen-2.5-14b** (Alibaba): Qwen 2.5 14B.
- **gemma-3-12b** (Google): Gemma 3 12B. It joined on 1 December 2026, after the first trial and before the seal. See
  "the late sitter" below.

## The three mixtures, built from the same minds and the same first answers

- **The router.** The lead's own first answer. The gate is the survey: for each portfolio, the mind that did best.
- **The router with hindsight.** The same, but the expert for each portfolio is chosen after the sitting, on the very
  questions of the sitting. No router that picks one expert for a portfolio can do better than this one.
- **The weighted vote.** Every expert answers, and each answer weighs its minds' right answers on the survey in that
  portfolio. Of equal weights, the first answer in alphabetical order.

"The best mixture" in a claim means the best of these three on the count in question: the most right answers, or the
fewest wrong ones.

## The sittings

- **The survey (the gate's only training).** The 600 survey questions of the Constitution's first trial, already
  answered and published. `data/survey.json` holds each mind's right answers there, by portfolio.
- **The late sitter.** Gemma 3 12B was not in that first trial. Before the dev sitting it was asked the same survey
  questions and the same 600 exam questions, alone, with the same prompt and the same settings, and read by the same
  law (`bench/late.mjs`, which checks the prompt and settings against the trial's own code; `data/late/`). It is
  treated like every other mind from there on: it can lead a portfolio, and all three mixtures have it as an expert.
- **The dev sitting (never a claim).** The 600 exam questions of that first trial. Round 1 is each mind's published
  plain answer; round 2 is asked for this build. The rule above and the pass marks below are settled on the dev
  sitting, before the seal. Its numbers are in `data/dev.json`, and in notes at the end of this file once it has been
  held.
- **The sealed sitting (the claims).** Fresh questions: for each of the six portfolios, the first 100 facts of the
  same public fact set that the first trial did not use, by the same dealing rule (`src/fresh.mjs`), or every one that
  is left when fewer are. Asked after the seal, to the same six models.
- **The planted fault.** On one question in five of the sealed sitting, the lead's first answer is replaced by a wrong
  answer of the right kind (the answer on file of the next question of the same relation). The rest of the room is
  then really cross-examined with that answer on the list, and the planted lead holds to it. A router hands over
  every planted answer, by construction. The claim is about how many the Ministry keeps.
- **The same sitting without the newest house.** Every sitting is heard twice: by the whole room, and by the room
  without its newest house (Gemma 3 12B). The questions and the first answers are the same. The lead, the three
  mixtures and the second round are worked out again for the five minds that are left, and that room's second round
  is really held. This shows what a new, independent house adds: to the Ministry, and to a mixture.
- **The time.** In the sealed sitting, the model time of every reply is kept with it, as the model runner reports it
  (reading the prompt and writing the answer; loading the model is not counted).

## The claims

**S1 · It knows more.** Made to answer every question, the Ministry is right on at least 1 point more of them than the best of the three mixtures.

**S2 · It is wrong far less.** The Ministry hands over fewer than half as many wrong answers as the mixture that hands over the fewest.

**S3 · It still answers most.** The Ministry keeps an answer on more than half of the questions.

**S4 · It scores more when mistakes count.** Counting one point for a right answer and taking one away for a wrong one, the Ministry scores at least 5 points in a hundred questions more than the best mixture.

**S5 · The second round earns its keep.** Answers kept in the second round are right at least 60 times in 100, and the lead changes a wrong answer to the right one at least as often as a right one to a wrong one.

**S6 · Better than a mixture that may stay quiet.** The answers the Ministry keeps are right at least 2 points more often than the same number of the weighted vote's surest answers.

**S7 · One bad expert does not sink it.** With a wrong answer planted in the lead's place on one question in five, the Ministry keeps at most 1 in 10 of them; a router hands over every one.

**S8 · Kept apart.** No fresh question was in the survey or in the dev sitting, and no model changed between the sittings.

**S9 · A new house helps it more.** Adding the newest house raises the Ministry's score by at least 2 points in a hundred questions more than it raises the best mixture's score.

How each is counted:

- **Right and wrong.** By the Constitution's reading: the first word of the answer against the first word of the
  answer on file, with case and punctuation ignored. Saying nothing, or "I can't tell", is neither right nor wrong.
- **S1.** A point is one question in a hundred of the sitting.
- **S2.** The Ministry's wrong answers are the kept answers that are wrong. A flagged question hands over nothing.
- **S3.** Without this, S2 could be passed by keeping nothing.
- **S4.** The marking of an exam where a wrong answer costs a mark: right answers minus wrong answers handed over.
  Saying "I can't tell" neither earns nor costs. The Ministry's score is counted on what it keeps; each mixture's on
  what it hands over. "The best mixture" is the one with the highest score. A mixture wins this only when wrong
  answers are nearly free, so the page also says, from the run, how cheap a wrong answer must be for that.
- **S5.** Counted on the questions that went to a second round. The lead "changes" when its pick in round 2 is not
  the rightness of its first answer: wrong to right, or right to wrong.
- **S6.** The weighted vote is allowed to stay quiet too: it is given its own surest answers (the largest share of
  the weight for the winning answer; of equal shares, by question id), as many as the Ministry kept. If the Ministry
  is no better than that, its law adds nothing to a vote that knows when to stay quiet.
- **S7.** A planted answer is "kept" when the Ministry's rule keeps it, in round 1 (another house had said the same)
  or in round 2 (another house picked it).
- **S8.** Counted by the sitting's own code (`bench/fresh.mjs`): fresh questions whose id is in the survey or in the
  dev sitting, and models whose fingerprint differs from the dev sitting's.
- **S9.** The score is S4's: right answers minus wrong answers handed over. It is counted four times on the same
  questions: for the Ministry and for the best mixture, each with the newest house and without it. A strong new model
  helps any system, so the claim is not that the Ministry gets better. It is that a new house is worth more to a room
  that needs a second opinion than to a router that only needs a better expert.
- **Too few to rule on.** Under 100 questions, no claim is ruled on. S6 needs 50 kept answers, S5 needs 20 answers
  kept in the second round, and S7 needs 20 planted answers. S9 waits for the sitting without the newest house.

## The scorecard (`src/scorecard.mjs`): counts, not claims

"Better than a mixture of experts" is not one number. A mixture answers every time and asks one model once. The
Ministry asks the whole room, some questions twice, and may say it cannot tell. So the page also shows one table for
each room (the whole room, and the room without its newest house), worked out from the same run by gated code. Its
rows are the router, the router with hindsight, the weighted vote, the Ministry, and the Ministry made to answer. For
each row it counts:

- **Right answers**, of all the questions.
- **How often its answers are right**: right answers, of the answers it hands over.
- **Answers given**, of all the questions. A mixture answers nearly always. The Ministry does not.
- **The score**: one point for a right answer, one taken away for a wrong one.
- **Wrong answers** handed over. This is the count the Ministry exists for.
- **Model calls**: how many times a model was asked. The router asks once for a question. The Ministry asks every
  mind, and every mind again when a second round is held.
- **Model time**: the seconds those calls took on this laptop. The router with hindsight has none: it is picked after
  the sitting, so nobody could have run it.

Under the table the page says, count by count, who does better: the Ministry or the router. The Ministry is expected
to lose on answers given, on model calls and on model time, and the page will say so. Nothing in the scorecard is a
pass or a fail: the claims above are.

## What is not claimed

- **Not a test of mixture-of-experts layers inside one model.** The three mixtures here pick or weigh whole models.
  A real mixture-of-experts model was not run: Mixtral 8x7B needs about 26 GB of memory, and this laptop has 16.
- **Not every kind of question.** Short facts with one right answer on file. Not advice, long writing or opinions.
- **Not many models.** Six local models of four houses, from three makers, on one laptop. Two of the houses are from
  one maker.
- **Not cheaper.** The Ministry asks every mind, and some questions twice. A router asks one mind once.
- **Not truth by agreement.** Two houses can share a mistake. Kept answers that are wrong are counted.
- **Not seats.** The lead here is named from the survey, as a router's gate would be. Seats are the Constitution's.
