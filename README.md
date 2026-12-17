# MarketMate: a weekly editorial calendar

Plan real posts in calendar order without signing into social platforms. Pick a week or one date, write and review a caption, then copy it when you’re ready to publish manually. Export the visible calendar dates without including caption text. The launch sprint is optional: it drafts a teaser, release post and follow-up for you to edit.

## Try it

Node 24 was used for the clean build. Run:

```sh
npm ci --ignore-scripts --legacy-peer-deps
npm run test:launch
NEXT_TELEMETRY_DISABLED=1 npm run build
python3 -m http.server 4321 --bind 127.0.0.1 --directory out
```

Open `http://127.0.0.1:4321/`. Pick a day or click **New post**. Add a title, date and caption. Edit the date to reschedule, then select **Calendar (.ics)**. It downloads only the posts currently shown by date, search and stage. **Captions** exports their full text. In-progress edits can normally be resumed from the same tab after closing the editor or refreshing. If a save fails, the editor keeps your text and offers download and retry. If another tab changed the planner, reload before saving; MarketMate will not overwrite that tab’s newer plan.

Saved posts live in plain text in this browser profile, not on a server. In-progress recovery lasts for the tab, not forever. Nothing is posted automatically. The calendar contains titles, channels and dates, so use neutral titles if you will share it. Clearing browser storage removes its copy of the plan.

## Cloudflare static hosting

Build: `npm ci --ignore-scripts --legacy-peer-deps && NEXT_TELEMETRY_DISABLED=1 npm run build`. Output: **`out/`**. This already uses Next.js static export. Upload all of `out/` (including `_next/` and its static 404 page) to [Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) or point [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/binding/) at `./out`. There is no SSR or API handler, so do not add OpenNext for this static build. No secrets or bindings are required. This repository does not configure or change an existing Cloudflare project.

Before launch, use a clean browser preview to create and reschedule a custom post. Reload and export a filtered week; confirm the downloaded calendar contains no captions.
