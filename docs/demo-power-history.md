# Demo power history

The Windows task DjuaPowerHistory launches scripts/demo-power-history.mjs at sign-in. It uses Node 24, the checkout’s mqtt dependency and the signed-in user’s Git credential manager. It runs independently of Vite, the local API and browser tabs. Keep the checkout and node_modules available. Windows sleep, sign-out, network outages and broker interruptions can leave gaps.

The first launch imports available telemetry for DJUA-KIN-000001 from the firmware dashboard database. The collector then subscribes directly to the device telemetry topic. Local readings live under %LOCALAPPDATA%\DjuaPowerHistory in power.sqlite. The 91-day rolling snapshot includes five-minute means, load sample counts and solar interval energy sums. No GPS or raw messages are published by the collector. The demo-power-history Git branch is public and its older commits can retain previously published aggregates.

Every 15 minutes the task publishes completed intervals. GitHub raw caching can add a delay. The app merges these buckets with newer live measurements, using Kinshasa calendar dates. Missing readings are excluded. Energy totals reflect only intervals observed with valid solar energy. Load can be partial when AC readings are missing.

Check Get-ScheduledTask -TaskName DjuaPowerHistory and the local published.txt timestamp. The most recent error, if any, is in last-error.txt. To publish immediately run node scripts/demo-power-history.mjs --publish. To pause or resume use Stop-ScheduledTask or Start-ScheduledTask with -TaskName DjuaPowerHistory. Disable-ScheduledTask prevents launch at the next sign-in.
