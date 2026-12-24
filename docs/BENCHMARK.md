# How the benchmark works

**Question:** when an AI model answers straight away, with no tools, how often does its answer hold up?

There are 100 questions in two sets: 60 about moving, and 40 about a day, half dinner and half errands. All of them come from a random generator with a fixed seed, and the generator doesn’t solve them. Every size and time is exact, so the reading of rough words plays no part. The first answers were saved before anything was scored.

| | |
| --- | --- |
| Model | Opus 5.6, on 23 December 2026 |
| First answer held up | **92 of 100** |

Run `npm run bench` to score them again. It takes about a minute and gives the same result each time. To test another model, use `npm run bench:ask` first.

## Moving: how many trips?

1. [`bench/moving/cases.ts`](../bench/moving/cases.ts) wrote 60 moves: a cargo van, a 10 ft truck or a 15 ft truck, with furniture and 5 to 60 boxes. Loads run from 20% to 125% of the vehicle’s space.
2. The model gave a number of trips for each, as quick estimates.
3. [`bench/moving/score.ts`](../bench/moving/score.ts) packed each move up to 3,000 ways. Where the first answer promised fewer trips than that, it got 30,000 more tries to prove itself right.
4. Every load was checked by [`check.ts`](../src/space/check.ts), and [`bound.ts`](../src/space/bound.ts) worked out the fewest trips possible.

| | Moves | First answer matched | Promised too few trips | Promised too many |
| --- | ---: | ---: | ---: | ---: |
| Under half full | 13 | 13 | 0 | 0 |
| **Half to completely full** | **41** | **34** | **7** | **0** |
| More than the van can hold | 6 | 6 | 0 | 0 |
| All | 60 | 53 | 7 | 0 |

The misses are cases 5, 6, 7, 18, 34, 54 and 57. Case 5 is proven: its couch and armchair can’t share the van in any position. The other six are not proven. No one-trip load turned up in 33,000 tries, but a cleverer one could exist. Of the 60 best loads, 47 are proven to be the best possible. In all, 257,091 loadings were built.

Loading by one simple piece of advice and nothing else matched the best load this often:

| Advice | Matched |
| --- | ---: |
| Biggest first | 43 of 60 |
| Longest first | 42 of 60 |
| Widest base first | 41 of 60 |
| Heaviest first | 39 of 60 |
| Tallest first | 32 of 60 |

## Days: will it be done in time?

1. [`bench/days/cases.ts`](../bench/days/cases.ts) wrote 20 dinners with 3 to 6 dishes, and 20 rounds of 4 to 6 errands with a driving time for every pair of places. The deadline is set close to the obvious total, sometimes under and mostly over, so guessing one answer never pays.
2. The model answered yes or no, using mental arithmetic.
3. [`bench/days/score.ts`](../bench/days/score.ts) searched every order. All 40 results are proven, and every plan was checked by [`check.ts`](../src/time/check.ts).

| | Questions | First answer matched | Said yes, wrongly | Said no, wrongly |
| --- | ---: | ---: | ---: | ---: |
| Cooking dinner | 20 | 20 | 0 | 0 |
| Running errands | 20 | 19 | 0 | 1 |

The miss is question 38. Of its 120 possible orders, exactly one gets home in time, with no minutes to spare.

## What could be wrong with it

- **It’s one model, asked once.** A different model, or the same one asked one question at a time, could do better or worse.
- **The two sets weren’t answered in the same way.** The moves were quick estimates. The days were added up more carefully, in several steps, though still with no tools. Some of the gap between 53 of 60 and 39 of 40 may come from that, and not from shapes being harder than times.
- **The model saw shorter versions of the questions.** For moves, a plain list of the items and the vehicle. For days, the same lists without the repeated instructions.
- **The model already knew the rules.** It had seen how the packing and planning rules work before it answered, which may have helped it. A model seeing these questions cold could do worse.
- **The packing rules were adjusted after the moving answers were saved.** The first scoring treated mattresses as rigid and let boxes balance on a mattress’s edge. Both were unrealistic, so they were fixed. The answers were not touched. The count of matches moved between 46 and 54 along the way.
- **Many of the moves are easy.** The 15 ft truck was never more than 63% full, and every first answer about it was right. Look at the “half to completely full” row for the hard ones.
- **Real life isn’t exact.** People lean and squash things, and nobody cooks to the minute.
