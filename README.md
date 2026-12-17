# MarketMate: a launch calendar without social logins

Take one release idea from rough notes to a three-post launch sprint. Start from a sample or write your own teaser, launch and follow-up plan. Review each caption, then export the filtered calendar without the captions or download a full text plan.

```sh
npm ci --ignore-scripts --legacy-peer-deps
npm run test:launch
NEXT_TELEMETRY_DISABLED=1 npm run build
python3 -m http.server 4321 --bind 127.0.0.1 --directory out
```

Visit **http://127.0.0.1:4321**, choose **Try a sample launch**, preview the three drafts and add them. Change one caption, set a post to Ready, then choose **Calendar (.ics)** to download just the posts in view. Clear your fictional posts before using the planner with real work.

No account, connected social profiles, automatic scheduling or analytics. It is a browser-local workshop; site data clearing removes plans. The .ics file contains titles, channels and dates, not captions. Anyone with the same browser profile can read saved text. Use neutral titles for a shared calendar.

The static preview uses a maintained Next.js 15 patch line instead of the starter’s unsupported 13.5.1. It was built from a clean lockfile install. Prototype built on a StackBlitz/shadcn-based starter. The review branch is a static browser preview, not a claim that the underlying repo is newly licensed for redistribution.
