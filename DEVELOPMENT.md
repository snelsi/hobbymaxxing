# Development guide

Start with the [local setup in the README](README.md#run-it-locally). Run commands from the repository root.

On Windows, if you manage Node.js with fnm, you can run a command with an explicit version, for example `fnm exec --using=24.18.0 pnpm.cmd dev`.

## Project layout

| Path                                                                        | What lives there                                                                                           |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [`app/`](app/)                                                              | Next.js routes for the home page, catalog, discovery feed, activity details, personal library, and guides. |
| [`content/hobbies/`](content/hobbies/)                                      | Activity manifests, translations, and original media.                                                      |
| [`content/tags.json`](content/tags.json) and [`data/ui.json`](data/ui.json) | Translated tag names and shared interface copy.                                                            |
| [`content/guides/`](content/guides/)                                        | Guide manifests, translations, and cover images.                                                           |
| [`lib/hobbies/`](lib/hobbies/)                                              | Catalog queries, request validation, and the browser-side API client.                                      |
| [`scripts/`](scripts/)                                                      | Content generation, validation, and browser smoke tests.                                                   |

Next.js renders the home page, catalog, and first discovery page using the same server queries as the public API. The browser uses TanStack Query for later discovery pages and checks that the retrieved card matches the saved activity ID. My Space receives the same localized card summaries for everyone and selects saves, likes, and recommendations in the browser. Activity details load the gallery too. In-app navigation can show details in a modal over the current list, while a direct link such as `/hobbies/bookbinding` opens the full page.

English is the default locale and uses unprefixed URLs such as `/catalog`. An explicit English path such as `/en/catalog` selects English and redirects to `/catalog`. Other locales use a prefix, as in `/de/catalog`. When a visitor opens an unprefixed URL, next-intl uses the saved language choice or the browser’s preferences to redirect to a supported language if needed. Timestamped ratings and bookmarks, the discovery position, and up to 60 undo entries live in `localStorage` under `hobby-maxxing.preferences`. Clearing site data removes saved preferences.

In Discovery, swipe left for **Not interested**, right for **Interested**, or up for **Not sure yet** when there’s no more content below. The left and right arrow keys rate the card. The down arrow scrolls the focused card when it overflows and skips the current card when used outside that scroll area. The catalog URL preserves the filters and how many pages you’ve loaded. My Space shows the most recent saves and likes first. Its Similar ideas list shows up to four matches based on the active tab. A match shares a primary tag from either activity or at least two secondary tags. Negative ratings lower the weight of matches, and each card names the activity and tags behind its recommendation.

## Add an activity

Use [the linocut manifest](content/hobbies/linocut/hobby.json) as a template. Each activity gets its own directory under `content/hobbies/`. The directory name becomes the ID used in links, ratings, and bookmarks. Keep it stable after publication.

Check the [catalog and idea backlog](HOBBIES.md) before starting a card. Compare what a beginner does and what they make or learn. Put another material, recipe, or setting under an existing activity when the same starter project still works. Give a close relative its own card when it offers a different skill or purpose, such as joining scraps into a new piece of cloth in Patchwork or fixing a worn garment in Visible mending.

```text
content/hobbies/linocut/
  hobby.json
  media/
    cover.webp
    first-print.webp
```

1. **Set the facts.** Pick an unused positive integer for `order`. The catalog uses it after the separately configured featured activities. Put the primary category first in `categories`. Add at least two keys from `content/tags.json` to `tags`, with the main interest first. Set `places` and `formats` for where and how someone can try the activity. Include a home or solo option when someone can actually try part of the activity that way.
2. **Choose the activity type.** Use `hobby` for a repeatable practice and `oneOff` for a complete project, outing, or game. Give close variants a shared `family`, such as `dance` for salsa and swing. Discovery alternates primary categories and shows one representative per family before its variants. A negative rating hides unrated siblings from the personal feed and recommendations. Skipping keeps them eligible, and families remain searchable in the catalog.
3. **Set the time and costs.** Use `usual` for the hobby’s single time estimate, in minutes. The cards and the duration filter use the same value. Set `budget` to the estimated cost to take up the activity, even when the preparatory exercise uses supplies already at home. Set `ongoing` to the approximate cost of a repeat session in euros, and set `ongoing` to zero for a one-off idea. When `ongoing` is above zero, add a translated `sessionCostNote` naming the expense, such as ink or venue admission. Include one-time purchases in `budget`.
4. **Write all seven translations.** Fill in `name`, `description`, `step`, and `kit` under `locales` for `en`, `ru`, `zh`, `ja`, `es`, `fr`, and `de`. Describe what the person will do and give them a first action they can carry out. If the full activity takes a venue, instructor, or partner, say what they can do now and what they’ll need when they go. Use informal second person (`ты`) in Russian activity copy. See the [editorial guidelines](AGENTS.md#writing-for-the-site).
5. **Add media.** Put local media in the activity’s `media/` folder and list items in display order in the manifest’s `media` array. Set `origin` to `"generated"` for images. Use the ID of an image as `cover` so you can reorder the gallery independently. Set translated alt text at `locales.<lang>.media.<id>.alt` when needed. Videos can use a local MP4 or WebM `file` or a direct HTTPS `url`, with an optional image `poster` and WebVTT `captions` keyed by locale.
6. **Build the content.** Run `pnpm content:build` after edits if the dev server is already running. The build checks the manifests and translations, writes the server indexes to `generated/hobbies/`, and copies listed media to `public/hobby-media/`. The source files in `content/` belong in Git. Development, production builds, and `pnpm check` generate their own output.

## Add a guide

Use [the guide about making time for a hobby](content/guides/make-time-for-a-hobby/guide.json) as a template. Put each guide in `content/guides/<slug>/` with a `guide.json` manifest and a 1200 × 630 JPEG cover in `media/`. The folder name is the URL slug. Set an unused positive `order`, two related hobby IDs, and a translation for each of the seven locales. Run `pnpm content:build` to validate the manifests and publish the covers. The home page, guide pages, and public API read the generated guide data.

## Public API

### Guides

`GET /api/guides?lang=fr` returns the ordered guide collection as localized JSON without authentication. It accepts the same seven languages as the hobby API and defaults to English. Unsupported languages return HTTP 400.

The response contains `lang` and `items`. Each item includes its `slug`, `cover` path, related hobby IDs in `related`, and the localized title, description, category, tags, image alt text, explanation, situations, and practice steps.

### Hobbies

`GET /api/hobbies` serves localized JSON without authentication. This example returns up to eight craft activities you can try at home for €25 or less.

```sh
curl 'http://localhost:3000/api/hobbies?lang=en&category=craft&place=home&budget=25&pageSize=8'
```

| Parameter          | Accepted values                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lang`             | `en` (default), `ru`, `zh`, `ja`, `es`, `fr`, `de`.                                                                                               |
| `q`                | Search words. Every word must occur somewhere in the localized name, description, first step, kit, categories, or tags.                           |
| `tag`              | One exact tag key, such as `carving`.                                                                                                             |
| `category`         | `craft`, `art`, `nature`, `photo`, `move`, `sports`, `food`, `music`, `games`, `tech`, `collect`, `social`. Matches any category on the activity. |
| `place`            | `home`, `outdoors`, `studio`, or `community`.                                                                                                     |
| `format`           | `solo`, `group`, or `guided`.                                                                                                                     |
| `budget`           | Maximum starting cost in euros, inclusive. Use `0` for free activities.                                                                           |
| `duration`         | Maximum estimated duration in minutes, inclusive.                                                                                                 |
| `kind`             | `hobby` or `oneOff`.                                                                                                                              |
| `ids`              | Comma-separated activity IDs.                                                                                                                     |
| `order`            | `catalog` (default) or `discovery`.                                                                                                               |
| `page`, `pageSize` | Page number starting at 1 and page size from 1 to 100. Defaults are 1 and 24.                                                                     |

The API filters before paginating and returns `items`, `lang`, `page`, `pageSize`, `total`, and `totalPages`. Items include the stable ID, cover URL, facts, all categories and participation formats, tag keys, and localized `name`, `description`, `step`, and `kit` fields. A page beyond the result set has an empty `items` array. Well-formed IDs that do not exist produce no matches. Invalid parameter values return HTTP 400 with a JSON `error` message identifying the affected parameter.

## Build and verify

- `pnpm check` builds and validates content, exercises localized messages, and checks types.
- `pnpm lint` runs ESLint for React, TypeScript, and Next.js. The ESLint workspace package uses TypeScript 6 for its compiler API while the app uses TypeScript 7.
- `pnpm format:check` checks Prettier formatting. Use `pnpm format` to apply it.
- `pnpm build` creates a production build. Serve it with `pnpm start`.

Set `SITE_URL` to the public site origin before building for deployment. It drives canonical URLs, social previews, and the sitemap. A Vercel build can use `VERCEL_PROJECT_PRODUCTION_URL`. Local builds default to `http://localhost:3000`. Keep the resolved public origin the same when serving the build. Verify the public domain in `/robots.txt`, `/sitemap.xml`, and the canonical link on an activity page.

For the Playwright smoke suite, leave the production server running in one terminal. In another, run

```sh
pnpm exec playwright install chromium
pnpm smoke
```

The smoke suite covers the API, discovery actions, bookmarks, keyboard and touch interaction, catalog search, details, and language switching. It uses `http://127.0.0.1:3000` by default. Set `BASE_URL` to test another server, `BROWSER_PATH` to use an installed Chromium browser, or `SCREENSHOTS=1` to save images to `output/playwright/`.

Run `pnpm exec playwright install webkit` and `pnpm smoke:webkit` to check navigation from a filtered catalog to My Space in portrait and after rotation, with both motion preferences.
