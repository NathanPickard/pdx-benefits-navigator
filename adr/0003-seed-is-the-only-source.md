# Make the seed the only source of program data

`data/programs.seed.json` is the only source of live values. `npm run merge` writes it to `data/programs.json` unchanged, then lists where the last scrape (`data/programs.scraped.json`) differs. Scraped values are suggestions: a person checks one against the official page and edits the seed. Validation fails if the two files differ in any field.

The merge used to lay scraped values over the seed, except for a list of locked fields and opted-out programs. They overwrote curated fields with expired and mislabeled tables, and a correction made in the seed could be silently undone by an older scrape. Validation compared only `eligibility`, so changes to other fields, such as `benefit_schedule`, passed unnoticed. The values that were live when this was decided were copied into the seed, so nothing users see changed.

## Considered Options

- **Lock more fields.** Rejected. Each new kind of bad value needs another entry, found only after it has shipped.
- **Let a scrape win when it is newer than the last edit.** Rejected. Newer is not more correct: a fresh scrape can read a stale or mislabeled page.

## Consequences

- A scrape never changes what users see. Picking up a real change takes a seed edit.
- The values copied into the seed from earlier scrapes are not verified by the move and still need checking.
- `kind` on a benefit schedule (ADR 0002) now lives in the seed.
