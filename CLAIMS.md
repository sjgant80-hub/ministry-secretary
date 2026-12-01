# The Secretary: the claims, registered before any fresh question was asked

This file and `src/claims.mjs` were committed before any AI model was asked a single question of the sealed sitting.
The verdicts are worked out by `src/claims.mjs` from the recorded sitting (`data/run.json`), and the bars in that file
are the bars below, word for word. A claim that fails stays on the page, failed, in red. No bar is moved after the
sitting. A claim with too few cases to rule on stays "not ruled on": it is never counted as passed. Before the sealed
sitting, `SEAL.json` freezes every file that can change a result, and the sitting will not start without it.

**Until the seal, this is a draft.** While there is no `SEAL.json` in this repository, the rule and the pass marks
here may still change. Every change is in this file's history. From the seal on, nothing here changes. What the dev
sitting showed, and what was changed because of it, is at the end of this file.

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
2. **The hearing.** Every mind answers alone. No mind is shown what another said.
3. **Kept.** The answer is **kept** when the Chamber bonds it (two houses give it, and more houses than give any
   other answer) **and** it is the lead's own answer. With it goes the number of houses that gave it.
4. **Flagged.** Otherwise the Ministry says it cannot tell.

A fact needs the lead and one more house. The lead alone cannot make one, and the room cannot make one against it.
A house is one set of weights: fine-tunes of a model are of its house. A house counts once for an answer, however
many of its minds give it.

There is no second round. One was built and tried on the dev sitting, and taken out before the seal: see the end of
this file.

**Made to answer.** A mixture always answers, so for a like-for-like count the Ministry is also made to answer every
question: the answer the room bonded, with the lead or against it; else the lead's own answer.

## The room (`bench/room.mjs`)

Six minds of four houses, from three makers. All run on one laptop, and nothing leaves it.

- **llama-3.2-1b** (Meta): Llama 3.2 1B, and two fine-tunes of it made on this machine. Three minds, one house.
- **qwen-2.5-7b** (Alibaba): Qwen 2.5 7B.
- **qwen-2.5-14b** (Alibaba): Qwen 2.5 14B.
- **gemma-3-12b** (Google): Gemma 3 12B. It joined on 1 December 2026, after the first trial and before the seal. See
  "the late sitter" below.

## The three mixtures, built from the same minds and the same answers

- **The router.** The lead's own answer. The gate is the survey: for each portfolio, the mind that did best.
- **The router with hindsight.** The same, but the expert for each portfolio is chosen after the sitting, on the very
  questions of the sitting. No router that picks one expert for a portfolio can do better than this one.
- **The weighted vote.** Every expert answers, and each answer weighs its minds' right answers on the survey in that
  portfolio. Of equal weights, the first answer in alphabetical order.

"The best mixture" in a claim means the best of these three on the count in question: the most right answers, or the
fewest wrong ones.

## The sittings

- **The survey (the gate's only training).** The 600 survey questions of the Constitution's first trial, already
  answered and published. `data/survey.json` holds each mind's right answers there, by portfolio.
- **The late sitter.** Gemma 3 12B was not in that first trial. Before the seal it was asked the same survey
  questions and the same 600 exam questions, alone, with the same prompt and the same settings, and read by the same
  law (`bench/late.mjs`, which checks the prompt and settings against the trial's own code; `data/late/`). It is
  treated like every other mind from there on: it can lead a portfolio, and all three mixtures have it as an expert.
- **The dev sitting (never a claim).** The 600 exam questions of that first trial, each mind's plain answer as
  published (or, for the late sitter, as given in its late sitting). The rule above and the pass marks below were
  settled on the dev sitting, before the seal. Its answers are in `data/dev.json`, and its numbers are at the end of
  this file.
- **The sealed sitting (the claims).** Fresh questions: for each of the six portfolios, the first 100 facts of the
  same public fact set that the first trial did not use, by the same dealing rule (`src/fresh.mjs`), or every one that
  is left when fewer are. Asked after the seal, to the same six models, each alone, with the one plain prompt.
- **The planted fault.** On one question in five of the sealed sitting, the lead's answer is replaced by a wrong
  answer of the right kind (the answer on file of the next question of the same relation). The rest of the room said
  what it said: every mind answers alone, so nothing else changes. A router hands over every planted answer, by
  construction. The claim is about how many the Ministry keeps.
- **The same sitting without the newest house.** Every sitting is heard twice: by the whole room, and by the room
  without its newest house (Gemma 3 12B). The questions and the answers are the same. The lead and the three mixtures
  are worked out again for the five minds that are left. This shows what a new, independent house adds: to the
  Ministry, and to a mixture.
- **The time.** In the sealed sitting, the model time of every answer is kept with it, as the model runner reports it
  (reading the prompt and writing the answer; loading the model is not counted).

## The claims

**S1 · It knows more.** Made to answer every question, the Ministry is right on at least 1 point more of them than the best of the three mixtures.

**S2 · It is wrong far less.** The Ministry hands over fewer than half as many wrong answers as the mixture that hands over the fewest.

**S3 · It still answers most.** The Ministry keeps an answer on more than half of the questions.

**S4 · It scores more when mistakes count.** Counting one point for a right answer and taking one away for a wrong one, the Ministry scores at least 5 points in a hundred questions more than the best mixture.

**S5 · More houses, more sure.** A kept answer is right more often the more houses gave it: each extra house adds at least 5 points.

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
  answers are nearly free.
- **S5.** The kept answers are put in groups by how many houses gave them: two, three, and so on up to every house
  of the room. Each group must be right at least 5 points in a hundred more often than the group with one house
  fewer. A router has nothing like this to offer: it hands over one answer, with no measure of how far to trust it.
- **S6.** The weighted vote is allowed to stay quiet too: it is given its own surest answers (the largest share of
  the weight for the winning answer; of equal shares, by question id), as many as the Ministry kept. If the Ministry
  is no better than that, its law adds nothing to a vote that knows when to stay quiet.
- **S7.** A planted answer is "kept" when the Ministry's rule keeps it: another house had given the same wrong answer.
- **S8.** Counted by the sitting's own code (`bench/fresh.mjs`): fresh questions whose id is in the survey or in the
  dev sitting, and models whose fingerprint differs from the dev sitting's.
- **S9.** The score is S4's: right answers minus wrong answers handed over. It is counted four times on the same
  questions: for the Ministry and for the best mixture, each with the newest house and without it. A strong new model
  helps any system, so the claim is not that the Ministry gets better. It is that a new house is worth more to a room
  that needs a second opinion than to a router that only needs a better expert.
- **Too few to rule on.** Under 100 questions, no claim is ruled on. S6 needs 50 kept answers, S5 needs 20 kept
  answers in every group and at least two groups, and S7 needs 20 planted answers. S9 needs a run that names its
  newest house.

## The scorecard (`src/scorecard.mjs`): counts, not claims

"Better than a mixture of experts" is not one number. A mixture answers every time, and a router asks one model
once. The Ministry asks the whole room once, and may say it cannot tell. So the page also shows one table for each
room (the whole room, and the room without its newest house), worked out from the same run by gated code. Its rows
are the router, the router with hindsight, the weighted vote, the Ministry, and the Ministry made to answer. For each
row it counts:

- **Right answers**, of all the questions.
- **How often its answers are right**: right answers, of the answers it hands over.
- **Answers given**, of all the questions. A mixture answers nearly always. The Ministry does not.
- **The score**: one point for a right answer, one taken away for a wrong one.
- **Wrong answers** handed over. This is the count the Ministry exists for.
- **Model calls**: how many times a model was asked. The router asks once for a question. The Ministry asks every
  mind once, as the weighted vote does.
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
- **Not cheaper.** The Ministry asks every mind. A router asks one.
- **Not truth by agreement.** Two houses can share a mistake. Kept answers that are wrong are counted.
- **Not seats.** The lead here is named from the survey, as a router's gate would be. Seats are the Constitution's.
- **Not a debate.** The minds do not talk to each other. A round in which they saw each other's answers was tried
  and taken out (below).

## What the dev sitting showed (never a claim)

The dev sitting is the first trial's 600 exam questions. It was read on 1 December 2026, before the seal, to settle
the rule and the pass marks. Everything here is from `data/dev.json` and `data/tried.json`. None of it is a result:
the claims above are ruled on fresh questions only.

<!-- dev notes: written by code from data/dev.json and data/tried.json -->
**The rule as it is sealed, on the dev questions: the whole room (six minds of four houses).**

- The leads, from the survey. geography: qwen2.5-14b; people: qwen2.5-14b; sport: gemma3-12b; business: gemma3-12b; language: gemma3-12b; everyday: qwen2.5-14b.
- The Ministry kept an answer on 414 of 600 questions (69.0%). 329 of those were right (79.5%) and 85 were wrong. It said it could not tell on 186.
- By how many houses gave the kept answer: 2 houses gave 82, 49 right (59.8%); 3 houses gave 158, 120 right (75.9%); 4 houses gave 174, 160 right (92.0%).
- The router: 377 right, 223 wrong. The router with hindsight: 378 right, 222 wrong. The weighted vote: 366 right, 234 wrong.
- Made to answer every question, the Ministry was right on 384 and wrong on 216.
- The score (one point for a right answer, one taken away for a wrong one): the Ministry 244; the router 154; the router with hindsight 156; the weighted vote 132.
- The weighted vote's 414 surest answers: 327 right. The Ministry's 414 kept answers: 329 right.
- Some mind of the room gave the right answer on 464 questions.

**The same questions without the newest house (five minds of three houses).**

- The leads, from the survey. geography: qwen2.5-14b; people: qwen2.5-14b; sport: qwen2.5-14b; business: qwen2.5-14b; language: qwen2.5-14b; everyday: qwen2.5-14b.
- The Ministry kept an answer on 381 of 600 questions (63.5%). 301 of those were right (79.0%) and 80 were wrong. It said it could not tell on 219.
- By how many houses gave the kept answer: 2 houses gave 186, 128 right (68.8%); 3 houses gave 195, 173 right (88.7%).
- The router: 367 right, 233 wrong. The router with hindsight: 367 right, 233 wrong. The weighted vote: 343 right, 257 wrong.
- Made to answer every question, the Ministry was right on 364 and wrong on 236.
- The score (one point for a right answer, one taken away for a wrong one): the Ministry 221; the router 134; the router with hindsight 134; the weighted vote 86.
- The weighted vote's 381 surest answers: 281 right. The Ministry's 381 kept answers: 301 right.
- Some mind of the room gave the right answer on 431 questions.

**The claims, as they would be ruled on the dev questions.** This is not a result. For S7 a fault was planted on
the dev questions by the sealed sitting's own rule (one question in five). S8 is about the sealed sitting only, and
is left out.

  - S1 would pass: made to answer all 600 questions, the Ministry was right on 384; the router on 377, the router with hindsight on 378, the weighted vote on 366.
  - S2 would pass: the Ministry handed over 85 wrong answers; the router 223, the router with hindsight 222, the weighted vote 234.
  - S3 would pass: the Ministry kept an answer on 414 of 600 questions (69.0%) and said it could not tell on 186.
  - S4 would pass: one point for a right answer, one taken away for a wrong one: the Ministry scored 244; the router 154, the router with hindsight 156, the weighted vote 132.
  - S5 would pass: of the answers the Ministry kept: 2 houses gave 82, and 49 of them were right (59.8%); 3 houses gave 158, and 120 of them were right (75.9%); 4 houses gave 174, and 160 of them were right (92.0%).
  - S6 **would fail**: of the 414 answers the Ministry kept, 329 were right; of the weighted vote's 414 surest answers, 327 were right.
  - S7 would pass: 120 wrong answers were planted in the lead's place; a router hands over all 120; the Ministry kept 5 (4.2%).
  - S9 **would fail**: one point for a right answer, one taken away for a wrong one: with the newest house the Ministry scored 244, and without it 221; the best mixture scored 156 with it, and 134 without it.

**What was changed because of the dev sitting, before the seal.**

1. **The second round was taken out.** The first design had one: on a question the first round did not settle,
   every mind was shown the answers that had been given (no names, no counts, in alphabetical order) and picked one,
   or said "I can't tell". A pick was kept when the lead and one more house agreed on it. It was held on 186 of
   the 600 dev questions, with all six minds. The right answer was on the list in 103 of them. It
   kept 52 answers, and 15 of them were right (28.8%). The lead's first answer was right
   on 48 of those 186 questions; after the round, counting its pick or else its first answer, on
   42. It changed a wrong answer to the right one 10 times, and a right one to a wrong one 16
   times. One mind (Gemma 3 12B) never said "I can't tell": it picked an answer every time. So agreement after the
   minds had seen each other's answers was worth far less than agreement between minds that answered alone, and the
   round made the Ministry's answers worse. The rule now uses only answers given alone. Every reply of that round is
   in `data/dev.json` ("tried"), its counts are in `data/tried.json`, and the code that held it is `bench/tried.mjs`.
2. **"Made to answer" was changed.** It had been: the kept answer, else the lead's pick in the second round, else
   the lead's first answer. It is now: the answer the room bonded, with the lead or against it, else the lead's own
   answer. On the dev questions that is right on 384; the lead's own answer alone (the router) is right on 377.
3. **S5 was replaced.** It had been "the second round earns its keep". With no second round it has nothing to rule
   on. The new S5 ("more houses, more sure") was written after the dev sitting showed the pattern above. Whether it
   holds on fresh questions is what the sealed sitting tests.
4. **The planted fault and the sitting without the newest house got simpler.** Neither needs a second round of its
   own any more. Every mind answers alone, so the rest of the room's answers do not change.
5. **No pass mark was moved to fit the dev sitting.** On the dev questions the Ministry is 1.0 points ahead of the
   best mixture when made to answer (S1 asks for 1), 0.5 points ahead of the quiet weighted vote (S6 asks for 2),
   and the newest house raised its score 0.2 points in a hundred more than it raised the best mixture's (S9 asks
   for 2). So S6 and S9 are expected to fail on fresh questions, and S1 may. They stay as they were written, and a
   failed claim stays on the page, in red.
<!-- end of dev notes -->
