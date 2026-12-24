# Wasgij puzzle collection

**Owned means owned or previously owned.** I pass puzzles on after completing them. The archive keeps each box, its photographs and its completion record permanently. The totals describe collection history, not what is on the shelf today.

## Collection at a glance

<!-- BEGIN GENERATED statistics -->

**114 ever owned** out of **177 known editions**, with **63 never owned**. Of the archived boxes, **60 count towards completion (52.6%)** and **54 have no standard completion photo**. Partial sets count once. The catalogue grows as editions are verified.

**Partially completed** — Original No.21 Football Fever! (1 of 2)

<!-- END GENERATED statistics -->

[Browse the website](https://matt-owen-81.github.io/wasgij/) · [Illustrated collection](PUZZLE_COLLECTION.md) · [Hints and artwork](HINTS_COLLECTION.md)

## Folder layout

| Path | Purpose |
| --- | --- |
| [images/box](images/box) | Box photographs; determines which puzzles are **owned** |
| [images/puzzle](images/puzzle) | Finished-puzzle photographs; determines which puzzles are **completed** |
| [images/hints](images/hints) | Locally archived hint artwork |
| [images/thumbnails](images/thumbnails) | WebP website previews only. Excluded from ownership and completion evidence. |
| [PUZZLE_COLLECTION.md](PUZZLE_COLLECTION.md) | Owned boxes and standard completion photographs |
| [HINTS_COLLECTION.md](HINTS_COLLECTION.md) | Reference artwork, hints and historical verification notes |
| [index.html](index.html) | Website source |
| [.nojekyll](.nojekyll) | Publish static files without Jekyll processing |
| [inventory.csv](inventory.csv) | Inventory of owned puzzles and completion status |
| [catalogue.csv](catalogue.csv) | Growing puzzle title catalogue (publisher-verified and user-supplied) |
| [PROJECT_INSTRUCTIONS.md](PROJECT_INSTRUCTIONS.md) | ChatGPT project workflow and photo-enhancement requirements |

## Inventory

Keep `Owned=Yes` after disposal. Never delete an archive entry or its evidence just because the physical puzzle has gone. Completion still requires a standard photograph. Partial sets count once, and remaining means no standard completion photo.

Identify an edition by **series + number + piece count**, distinguishing genuine artwork variants by title and manufacturer item number where available, as with Imagine… No.01. Count each distinct owned box once. A matching finished-puzzle image marks it completed. A `2x1000` edition contains one 1000-piece standard puzzle and one 1000-piece puzzle reproducing the box image; it still counts as one owned entry. Multiple photos of the same puzzle count once. The Jubilee special has both puzzles completed, with two standard photographs archived (second completed 2026-11-22). The archived second puzzle of Original No.21 Football Fever! uses Puzzle2.jpg following its rename from Puzzle1.jpg. Partial sets with standard photos count once in the photo-based completed total. Completion is inferred from file presence, not independently verified from the photograph.

The inventory records `Series`, `Number`, `Title`, `Piece Count`, `Owned`, `Completed`, `Notes`, `Puzzle ID`, `Box Photo`, `Puzzle Photos` and `Progress`. Unknown titles remain blank until confirmed.

## Image naming

- `Wasgij - Christmas - No.01 (1000) - Box.jpg`
- `Wasgij - Christmas - No.01 (1000) - Puzzle.jpg`
- `Wasgij - Christmas - No.01 (1000) - Puzzle (Restore pieces).jpg` (if applicable)

Use two digits for numeric numbers below 10. Descriptive identifiers (e.g. `No.Volume1`) are preserved. Where multiple puzzle photographs exist, numbered suffixes such as `Puzzle1.jpg` are supported.

## Website and hints

The [website](https://matt-owen-81.github.io/wasgij/) defaults to **Owned or previously owned** and can also display editions never owned. The [illustrated collection](PUZZLE_COLLECTION.md) remains owned-only. [Hints](HINTS_COLLECTION.md) distinguishes historical 150-piece artwork; missing official hints are explicitly marked. See [Pages deployment](#pages-deployment) for the publishing source and checks.

### Browsing and shopping

- **Collection progress** shows ownership and completion by series across the full archive. Left means owned boxes without a standard completion photo. A partial set counts once towards completion. The individual puzzle count includes each component inside a set, regardless of completion.
- **Shopping list** opens editions never owned in compact view. Passing a puzzle on never puts it back on the shopping list. Filter by artwork to avoid buying the same design in a different edition. Matching artwork links to the owned edition. This compares Artwork IDs across known editions only. Return to **Collection** to restore the previous view.
- Search by title, item number, ID or a series and number such as `Original 21`. A search such as `Retro Original 1` looks up the base series and number. It does not establish that every result had a Retro release. A standalone `Retro` search finds references labelled Retro in the artwork URL.
- Each W number links to one edition. **Copy view link** includes the filters, layout and search text. **Remember filters on this device** is optional and uses browser storage. A shared URL takes precedence. Uncheck the option to remove saved preferences, or use **Reset filters** to return to Owned or previously owned with all sizes selected.

### How the website reads the archive

The site reads the two CSVs directly. It joins the inventory to the catalogue by **Puzzle ID** and looks up reference images by **Artwork ID**. Search for either ID to find an edition or all editions sharing its design. Markdown remains available for browsing and is checked against the CSVs.

| Field | Maintenance rule |
| --- | --- |
| Puzzle ID | Allocate the next unused W number across both files, padded to at least four digits. Use the same ID in both files. An owned box awaiting a title keeps its ID when added to the catalogue. |
| Artwork ID | Allocate the next unused A number for a new design. Share only when the actual artwork matches. Keep distinct variants and different mini designs separate. |
| Reference Image | Use the matching hints entry’s main image. Repeat the same URL or encoded local path for every edition sharing the artwork. Leave blank for archive box fallback. |
| Display Series and Display Label | Optional overrides for the series grouping and heading prefix. Preserve the archive series and number. |
| Box Photo and Puzzle Photos | Use exact repository-relative paths with literal spaces. Separate multiple standard photos with a vertical bar without surrounding spaces. Keep numbered suffixes. Exclude restored and reference images. |
| Progress | Optional confirmed component count such as `1 of 2`. Record partial sets here and in Notes. Photo counts alone do not establish component counts. |

Keep IDs through title corrections, reordering and ownership changes. Never recycle a retired ID. Check the series, number, pieces and actual artwork before linking a new purchase to an existing edition. See the legacy exceptions below.

### Website previews

Cards load lazily and open the full-size source when clicked. For Wasgij shop artwork the site requests a 768-pixel width from the publisher. Historical archive URLs remain unchanged. Owned cards with a local primary cover use `images/thumbnails/<Puzzle ID>.webp`. If a preview fails, the site retries the full source, then the archive box when available. Completed photographs are linked directly.

When adding a local primary cover, run `python scripts/thumbnails.py` from the root with Python 3.10+ and Pillow with WebP support. Do this before regenerating the Markdown. Review and commit the new previews with the archive update. Existing files are skipped. If the source changes, review and approve replacement of its preview separately. The script preserves the full frame and aspect ratio, applies EXIF orientation and limits the longest side to 768 pixels without enlarging. It never writes to the source photographs.

### Pages deployment

[Pages build and deployment](https://github.com/Matt-Owen-81/wasgij/actions/workflows/pages-build-test.yml) validates the archive and builds an isolated site. Pull requests only package a preview. The build log reports the uncompressed site size in bytes and the photo count. Archive health measures the original files separately.

The optimised site serves sRGB JPEG copies at quality 85, limited to 2048 px for boxes and 3072 px for puzzles on the longest edge. Untagged photos are treated as sRGB. The repository and illustrated collection retain full-resolution originals. A build of 900 MB or more fails before publication.

1. Keep the existing main/root source until the owner approves the change and manually merges the workflow. Confirm the latest main build passes.
2. With approval, select **Settings → Pages → Build and deployment → Source → GitHub Actions**. Run **Pages build and deployment** on main. Subsequent pushes to main trigger the workflow automatically.
3. Confirm the publish step succeeded for the latest main SHA. Check both CSVs, filters, box and puzzle links, and a large photo’s dimensions on the live site. A successful build alone does not confirm publication. If the source is still branch-based or the commit is stale, publication is skipped.
4. If recovery is needed, correct the build through a reviewed PR and run the latest main. Reverting to main/root requires owner approval and a check that the full archive still fits.

## Maintenance

Keep both CSVs in UTF-8 with quoted fields. Use the [hints](HINTS_COLLECTION.md) series order. Within each series, sort numeric identifiers first, then descriptive identifiers in natural order. Sort Advent calendars newest first and place the Jubilee special under Destiny. Break ties by canonical piece count, title and item number. Preserve archive identifiers and leading zeros.

### Legacy filenames

Keep these existing names when matching box and puzzle photographs. These exceptions apply only to the listed archive editions.

| Edition | Filename pieces | Inventory pieces | Catalogue and website pieces |
| --- | --- | --- | --- |
| Original Nos.21 and 27 | 1000 | 2x1000 | 2x1000 |
| Christmas Nos.12–17 | 1000 | 2x1000 | 2x1000 |
| Destiny No.01 | 1000 | 2x1000 | 2x1000 |
| Christmas No.10 | 1000 | 1000 | 2x1000 |

After photo or metadata changes, reconcile inventory, illustrated entries, hints where relevant and README totals. Preserve original photographs. See [project instructions](PROJECT_INSTRUCTIONS.md) for the full process.

## Puzzle title catalogue

The separate [catalogue CSV](catalogue.csv) began with **173 distinct listings** transcribed from [Wasgij's official puzzle archive](https://wasgij.com/collections/archive) (pages 1–8, checked 25 October 2026). Its fields are `Series`, `Number`, `Title`, `Piece Count`, `Source`, `Date Added` (YYYY-MM-DD), `Item Number`, `Puzzle ID`, `Artwork ID`, `Reference Image`, `Display Series` and `Display Label`. The 173 discoveries describe the initial review. Preserve original discovery dates through consolidation and use the actual addition date for new listings. Entries can be verified from the publisher or supplied by the user.

This is a **growing reference catalogue, not a guaranteed complete official history**: the official archive may omit historical editions, special releases, or listings not present in those pages. Some original editions have different piece counts from modern reissues. Do not automatically treat catalogue entries as owned or completed, and do not change archive image filenames solely to match official titles.

## Regenerating the collection

Update the CSVs and archive photos, then run these commands from the repository root using Node.js 24.

```sh
node scripts/validate.mjs --write
node scripts/validate.mjs
git diff -- README.md PUZZLE_COLLECTION.md
```

The first command rebuilds the marked statistics, overview tables, navigation and illustrated entries in memory. It writes changed Markdown only after the archive checks pass. Upload missing photographs to the feature branch before final regeneration. Commit the reviewed output alongside the data changes. The second command checks for stale output without writing files. Pull requests run this read-only check automatically.

Keep introductions and commentary outside the generated regions. Edit individual notes in inventory.csv using the Notes column. Each run replaces the text between the generated markers. Keep historical details in the notes or in the surrounding prose. The generator leaves hints, instructions, CSVs and images untouched.

## Automated checks

Run `node scripts/validate.mjs` from the repository root with Node.js 24. No package installation is required. The same command runs on pull requests targeting main, including drafts. A missing photo fails the check until the matching JPEG is pushed to the feature branch. Check the Actions log for the affected file or edition.

The checks compare both CSVs, archived filenames, illustrated entries, hint references and summary totals. They exercise the website's data loading and filters with a simulated document. Review actual photographs, external artwork and browser layout manually. When changing Markdown structure, CSV columns or filter markup, update the corresponding checks in `scripts/` together.

## Archive workflows

Start a feature branch from main. Open a draft pull request against main and verify uploaded evidence before manual merge.

### 1. New box photograph — add an owned puzzle

```mermaid
flowchart TD
    A[New box photograph received] --> B[Enhance photo and confirm series, number and piece count]
    B --> C[Check archive identity and artwork variant]
    C --> D{Ever owned?}
    D -->|Yes| E[Flag duplicate; do not add a second inventory row]
    D -->|No| F[Look up series, number and edition in catalogue.csv]
    F --> G{Title found in catalogue?}
    G -->|Yes| I[Use catalogue title]
    G -->|No| H[Review full official Wasgij catalogue; add all missing verified listings with date and source]
    H --> J{Uploaded puzzle now matched?}
    J -->|Yes| P[Use newly verified catalogue title]
    J -->|No| Q[Ask user for title]
    Q --> R{User supplied title?}
    R -->|Yes| S[Add user-supplied title to catalogue with date added]
    R -->|No| T[Leave inventory title blank and flag pending]
    P --> K[Add box image to images/box on feature branch]
    S --> K
    T --> K
    I --> K
    K --> L[Update inventory from box and standard photos]
    L --> M[Update hints and regenerate Markdown] --> V[Verify links and counts in draft PR]
    V --> N[User reviews and manually merges]
```

**Rules:** Box-image presence alone establishes ownership, even without a known title. Search the local catalogue first. If the title is missing, review the full available [Wasgij catalogue](https://wasgij.com/collections/archive), including paginated and current listings, and add **all** missing verified in-scope listings, excluding unowned 150-piece editions, to `catalogue.csv` with source and current `Date Added`, then retry matching. Ask the user if the title remains unknown; add user-confirmed titles with source and date; leave the title blank pending confirmation otherwise. Do not guess titles or equate different editions solely by puzzle number. Preserve the source photograph. Do not modify `main` directly.

### 2. New completed-puzzle photograph — mark completion

```mermaid
flowchart TD
    A[New completed-puzzle photograph received] --> B[Enhance photo; check for missing pieces]
    B --> C[Match edition and variant using legacy mappings]
    C --> D{Matching box photo exists?}
    D -->|No| E[Flag unmatched puzzle photo; request box image or confirmation]
    D -->|Yes| F[Check for existing puzzle photos and avoid unintended overwrite]
    F --> G[Add standard puzzle JPEG to images/puzzle on feature branch]
    G --> H{Missing pieces?}
    H -->|Yes| I[Also add separately labelled restored JPEG]
    H -->|No| J[Keep standard JPEG only]
    I --> K[Update inventory and record partial progress]
    J --> K
    K --> L[Regenerate Markdown] --> V[Check links, counts and hints in draft PR]
    V --> M[User reviews and manually merges]
```

**Rules:** Only a standard matching completed-puzzle photograph marks an owned puzzle as completed; a restored-only file does not. Multiple photographs count as one completion. If no box image exists, report the unmatched photo rather than adding an owned row. All updates require a feature branch, pull request and manual merge.

## Archive health

[Archive health](https://github.com/Matt-Owen-81/wasgij/actions/workflows/health.yml) runs on pull requests, on the first of each month at 06:17 UTC and on manual dispatch. See the Actions summary and download the JSON report within 60 days. It never changes the archive.

- Pull requests compare tracked images with their base commit. Scheduled and manual reports compare against the first-parent snapshot from 35 days ago, or the earliest available snapshot. Growth measures the checked-in images directory, excluding Git history.
- A failed decode, format mismatch or difference from the committed blob fails the check. Review replacements, removals, duplicate content, colour issues and unusual dimensions manually. Untagged files have an unknown colour space. Resolution thresholds are advisory.
- Scheduled and manual runs also check external links from the hints collection and catalogue reference images. Only approved HTTPS hosts are contacted. The checker pauses a host after throttling, access denial or repeated errors. Skipped or unreachable links are warnings. A successful response cannot verify that the artwork is correct.
- Run `python scripts/health.py` locally with Pillow installed. Add `--links` to include network checks. Keep the resulting `archive-health.json` out of commits. Monitoring does not replace backups.
