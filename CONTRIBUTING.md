# Contributing

Thanks for having a look. Small changes are welcome, and so are questions.

## Set up

Follow [Option 3 in the README](README.md#option-3-get-the-code), then check that everything passes before you change anything:

```sh
npm test
```

## Easy things to add

### A question of your own

1. Copy a file in [`examples/`](examples) and give it a new name.
2. Change the question, the steps or the things. The format is described at the top of [`src/world.ts`](src/world.ts).
3. Try it:

   ```sh
   npm run try -- examples/your-file.json
   ```

4. Run `npm test`. It reads every file in that folder.

To show it on the page, add it to `owns` in [`src/app/examples.ts`](src/app/examples.ts).

### A dish or a stop

Add one line to [`src/time/catalog.ts`](src/time/catalog.ts). For example:

```ts
dish('fried rice', 'egg fried rice', ['Chop for the fried rice', 10, 15, 'you'], ['Fry the rice', 8, 12, 'you+burner']),
```

The numbers are the least and the most minutes it usually takes.

### A piece of furniture

Add it to [`src/space/catalog.ts`](src/space/catalog.ts) with a small, a usual and a large size in inches, and say where the sizes came from.

## Bigger changes

[Open an issue](https://github.com/rishitha-muddana/tryfirst/issues/new/choose) first, so we can agree on the idea before you spend time on it.

- **Changed a rule?** Change it in the planner and in its checker, [`src/space/check.ts`](src/space/check.ts) or [`src/time/check.ts`](src/time/check.ts). They’re kept apart on purpose, so one can catch the other’s mistakes. Add a test for the new rule.
- **Changed an engine?** Run `npm run bench`. If a number moves, update the README and [`docs/BENCHMARK.md`](docs/BENCHMARK.md) and say why.
- **Changed the page?** Run the browser tests:

  ```sh
  npx playwright install chromium
  npm run build && npm run test:page
  ```

## What the tests cover

There are 100 unit tests and 16 browser tests.

- One takes 120 small random days, tries every possible start time for every step, and confirms the planner is never beaten when it says it can’t be.
- Another packs 150 random moves and checks that no rule is ever broken.
- The browser tests include automated accessibility checks on a laptop and a phone, and open the one-file version with the network off.
- If the benchmark changes and the README doesn’t, a test fails.

## Send it

1. Fork the repository and make a branch.
2. Commit your change with a short message that says what it does.
3. Open a pull request. The same checks run there by themselves.
