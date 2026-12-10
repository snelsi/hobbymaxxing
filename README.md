# Hobby Maxxing

**Find a hobby you can actually try.**

Hobby Maxxing is a free, browsable guide to 250 hobbies and one-off activities. Every card gives you a first step, a short list of supplies, and an idea of how much time and money to set aside. Start with a notebook by the window, a square of scrap paper, or a park bench.

![Two people arranging wooden tangram pieces on a table under a warm lamp](content/guides/take-back-your-evening/media/cover.jpg)

## Why it exists

An activity can sound good in a list and still leave you wondering what to do when you sit down. “Try origami” leaves that part open. Folding a dog’s face from one square of paper gives you something you can finish before dinner. From there, you can decide if you’d like to fold another one.

That’s the idea behind Hobby Maxxing. Fit the first try into the time, space, and budget you have today. Some activities are worth coming back to every week. Others make for a good afternoon on their own.

## How to explore

| Where        | What you can do                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| **Discover** | Browse one idea at a time. Rate it, skip it, or open the first step. You can undo your last action.    |
| **Catalog**  | Search by hobby or material. Try combining _At home_, _Solo_, and a 60-minute limit.                   |
| **My Space** | Find your bookmarks, liked ideas, and related activities. Your ratings and saves stay in your browser. |
| **How-Tos**  | Read short guides on getting started, making time for a hobby, and picking it up again after a break.  |

The site and its activity cards are available in English, Russian, Simplified Chinese, Japanese, Spanish, French, and German.

## Run it locally

Use Node.js 24 and the pnpm version pinned in [package.json](package.json). Install dependencies and start the dev server from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000).

## Project docs

- [Development guide](DEVELOPMENT.md) covers the app structure, content workflow, public API, and checks.
- [Hobby catalog and idea backlog](HOBBIES.md) lists all 250 activity files and 624 ideas for future cards.
- [Further reading](RESEARCH.md) lists references on leisure, habits, and getting started.
