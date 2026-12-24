# The film

`npm run film` renders `public/film/tryfirst.mp4` at 1920 × 1080 and 60 frames a second. It needs FFmpeg with libx264, Python 3 with NumPy, and Chromium (`npx playwright install chromium`, or `PW_CHANNEL=chrome` to use installed Chrome). `npm run film -- 6 37` renders stills at those seconds instead.

It’s 55 seconds long and made for someone who has never heard of the project. It goes in this order: what it is, one example, how it works, what you get, what else it can do, and whether it helps. The bar along the bottom shows where you are.

- **Picture.** `film/film.ts` draws any moment from a time in seconds, with the same van, kitchen and town as the page. The inches, the loads, the 47 of 60, the dinner times, the 1 of 120 orders and the 92 of 100 are worked out by the engines or read from the benchmark, not typed in.
- **Timing.** `film/timeline.json` holds every cue. The picture and the sound both read it, so moving a moment moves its sound.
- **Sound.** `film/score.py` synthesises the music and effects. Nothing is sampled or licensed.
- **Method.** The pacing and review steps follow [Cinetic](https://github.com/Leonxlnx/cinetic). No code from it is included.
- **The questions** are real ones. The move is number 5 in the moving benchmark, shortened in the chat bubble. The errands are number 38 in the day benchmark. The AI model’s answers to both are the ones it gave.

The clip in the README is cut from the film with FFmpeg.
