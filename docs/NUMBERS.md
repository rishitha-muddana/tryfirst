# Where the numbers come from

## Sizes, for moving day

**Vehicles** are the inside sizes and load limits [U-Haul lists for its trucks](https://www.uhaul.com/trucks/), read in December 2026 and turned into inches.

| | Length × width × height | Load limit |
| --- | --- | ---: |
| Cargo van | 114 × 67 × 56 in | 4,030 lb |
| 10 ft truck | 119 × 75 × 73 in | 2,850 lb |
| 15 ft truck | 180 × 92 × 86 in | 6,385 lb |
| 20 ft truck | 234 × 92 × 86 in | 5,700 lb |

The space above the cab in the larger trucks isn’t counted. Neither is the size of the door opening, which is a little smaller than the inside.

**Mattresses** use the standard US widths and lengths. The three sizes are three thicknesses.

**Moving boxes** use the common small (16 × 12 × 12 in), medium (18 × 18 × 16 in) and large (18 × 18 × 24 in).

**Everything else is an estimate.** The small, usual and large sizes in [`catalog.ts`](../src/space/catalog.ts), and all the weights, are typical values chosen for this project. They weren’t taken from a survey. If you know better ones, a pull request to that file is welcome.

### The packing rules

| Rule | Detail |
| --- | --- |
| Everything stays inside | On all six sides |
| No two things share a space | |
| Everything is held up | At least 60% of its underside. Blankets can fill gaps of up to 2 in |
| Upright things stay upright | Fridges, washing machines, dressers, TVs and others |
| Tops are respected | Nothing on a TV or lamp. Only light things on a couch or mattress, and nothing once they’re stood on end |
| Mattresses can bend | By up to 12% of their width. Box springs can’t |
| There’s a way in | Nothing already loaded stands between a piece and the back door |
| Weight | Within the vehicle’s listed limit |

## Timings, for dinner and errands

**These are estimates too.** The least and most minutes for each of the 31 dishes and 20 stops in [`catalog.ts`](../src/time/catalog.ts) are typical home-kitchen and errand times chosen for this project, not measurements. Opening hours are common ones, not any real shop’s. Change any of them on the page.

**The oven** holds one dish at a time unless you say otherwise. Many real ovens fit two if they bake at the same heat, so “two racks” is worth typing.

**Driving** takes 8 to 16 minutes between any two stops unless you give your own times. The distances in the drawn town are only a picture.

### The rules for a day

| Rule | Detail |
| --- | --- |
| Every step gets its full time | Once started, it isn’t interrupted |
| Shared things have a limit | One oven, four burners, one cook, unless you change them |
| Steps wait their turn | A pie can’t cool before it has baked |
| Places have hours | A stop has to finish before closing, and a pickup starts exactly on time |
| Nobody is in two places at once | Every drive takes its time, the one home included |
