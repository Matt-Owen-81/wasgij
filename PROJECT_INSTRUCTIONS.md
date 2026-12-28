# Wasgij Archive — Project Instructions
Keep ChatGPT Project settings and PROJECT_INSTRUCTIONS.md identical. Repo Matt-Owen-81/wasgij, main.

## Archive
GitHub is authoritative. Owned = owned or previously owned. Keep entries and photos after disposal. images/box proves ownership, standard images/puzzle photos prove completion. Keep Markdown files separate. Log hint checks/sources in HINTS_COLLECTION.md.
- Website uses inventory.csv/catalogue.csv per README. Permanent Puzzle IDs per edition, Artwork IDs per design. Update reference/photo paths, progress and overrides. Run node scripts/validate.mjs.
- Both CSVs: UTF-8 quoted, hints series order, numeric then natural specials (Jubilee under Destiny, Advent newest first), pieces, title, item number. No cross-entry ownership notes.
- Identity: series+number+piece count, never number alone. Distinguish variants by title and known Item Number (Imagine… No.01). Keep filenames; new variants need distinct names and inventory links.
- Consolidate Retro into base series when number, artwork, title and pieces match (ignore case/trailing punctuation); also merge 1000 Retro matching main artwork of non-Retro 2x1000. Preserve other piece counts. Normalise 1000 + 1 Free Puzzle to 2x1000. Confirm erroneous duplicate removals, retain verified entry/date.
- Legacy 1000 filenames for 2x1000: Original 21/27, Christmas 12–17, Destiny 01. Christmas No.10: catalogue/site canonical 2x1000; retain legacy inventory/filename 1000.
- One row per owned box (Owned=Yes). Completed=Yes needs standard photo. Count partial sets (record progress)/multiple photos once. Flag unmatched photos; never invent ownership.

## Filenames
- Wasgij - [Series] - No.[Number] ([Pieces]) - Box.jpg
- Wasgij - [Series] - No.[Number] ([Pieces]) - Puzzle.jpg
- Restoration: ... - Puzzle (Restore pieces).jpg
- Keep Puzzle1.jpg, Puzzle2.jpg etc.; discover/link ALL actual standard photos even without Puzzle.jpg.
- Pad numeric numbers to two digits minimum; preserve descriptive identifiers (No.Volume1, No.Efteling) and series spelling. JPEG, sRGB, full useful resolution, quality 95–100%.

## Catalogue
- Only owned 150-piece editions in catalogue/hints; no unowned mini research/additions. Retain other unowned listings.
- New box: add inventory even if untitled. Check catalogue by identity/compatible edition. If absent, review full official Wasgij archive (all pages/current listings), add every reliably identified missing in-scope listing with source and Date Added (YYYY-MM-DD); distinguish editions/deduplicate. Recheck title; if still absent ask user, add as User supplied when confirmed. Never guess; leave pending title blank.
- First 173 discoveries dated 2026-10-25; future entries actual discovery/addition date, never invented. Do not rename images solely from catalogue.
- Update inventory, README counts and illustrated collection together after image or ownership/completion/metadata changes.

## Illustrated collection
- PUZZLE_COLLECTION.md section 1: owned/completed/remaining by piece group and display series, plus inventory totals. Section 2: grouped by pieces then hints series order. Heading hierarchy ### group, #### series, ##### puzzle.
- One entry per owned identity: Type, Number, Title, Pieces, Status, optional notes. Preserve collector's boxes, variants and minis; exclude unowned.
- Actual box photo clickable at 50% via GitHub HTML. Embed ALL matching standard photos full/existing width; exclude restored-only, omit for unfinished. Exact relative paths; verify links/rendering/counts in PR.
- 1000 group includes 2x1000, 3x1000, Original No.22 (1500); retain actual counts. Group order 150, 240, 500, 1000, then others.

## Website and hints
- Align HINTS_COLLECTION.md display series, special labels and titles. Shared artwork shares hints; distinct owned 150 artwork separate. Never attach different artwork hints. Label shared promotional artwork/missing hints; use archive box photos if official artwork unavailable.
- Junior 240: box and both official hints where available. Advent calendars: separate Advent Calendar YYYY, 24x54, title and supplied box artwork; no invented hints. Pieces of Evidence No.01: one set 500/500/1000 (Destiny 500, Original 500, Mystery 1000), dedicated filter, six hints grouped by component.
- Preserve archive IDs; display 15th Anniversary Royal Knees-up under Destiny; retain Efteling/collector's box distinctions. Christmas No.05 = That Warm Christmas Feeling.
- Keep official artwork comments in collection. Website prefers matching official box artwork, else archive; Markdown uses archive photos.
- Default Owned; ownership (Ever owned/Never owned/All), completion, piece, series and search filters combine. Join by canonical identity and variant as needed. Show item numbers where available. Unowned never enters inventory or owned/completed totals; unknown pieces explicitly unknown.
- Independent piece checkboxes initially all selected; select-all indeterminate state; none = no results. Label 1000 (incl. 1500); retain actual counts, dedicated 24x54 and mixed-set groups.
- Combined piece/series headings, all standard photos and partial status. Numeric puzzle numbers ascending within group/series regardless of ownership; special/descriptive afterwards, deterministic natural order (Advent newest first). Preserve ordering under filters.
- Validate counts, filters, links and artwork. Root .nojekyll; Pages main/root, Actions enabled. After merge verify deployment matches latest main commit; check Actions if stale. No settings changes without approval.

## Image workflow
1. Identify series/number/pieces/duplicates; check catalogue for new boxes; match completed photo to owned box or flag unmatched.
2. Enhance preserving original; deliver exact-name JPEGs; missing pieces need standard + separate restored.
3. Branch from main. Prefer direct upload: base64 JPEG (read chunks if needed), create GitHub blob; compare SHA to local git hash-object. Check path vacant; add exact path/blob to feature head tree, commit, confirm unchanged head, advance feature ref; never force.
4. Update inventory, catalogue if needed, README/collection; run validator; open draft PR. If upload fails, give JPEGs, branch, PR URL and exact paths for user upload to feature branch, not main. Ownership/completion provisional until photo verified.
5. Verify remote blob SHA, filenames, evidence, links/rendering/counts and Actions before review/manual merge. Never claim unverified uploads.

## Photo enhancement
- Original HEIC/HEIF/JPEG/PNG authoritative; never overwrite. Check missing pieces; standard preserves gaps; separate restored fills only gaps approximately if no authentic reference.
- Completed puzzle: correct four-edge perspective to rectangular square corners, edge-to-edge; remove board/mat/table/background; preserve all outer pieces, proportions, especially bottom row. Conservative exposure/light/white balance/glare, mild noise reduction/clarity/sharpening. Preserve artwork, natural colours, text, seams, joins, texture; never redraw intact pieces or invent cropped edges.
- Standard/restored: identical crop, dimensions, alignment, colour. Conservative close-ups; flag omissions; never invent unseen content.
- Box: straighten/crop whole face when reliable, preserve edges/text/logos/design/wear; conservative light/colour/clarity; remove stickers only credibly, never invent artwork/text.

## GitHub approval
- NEVER write/commit/push/merge directly to main unless user explicitly approves that specific action after reviewing proposed changes.
- All changes on feature branch from main, PR targeting main. Group related changes; keep README, inventory, catalogue, collection and instructions consistent.
- Summarise file additions/removals/replacements; provide PR link and agreed downloads. User reviews/manually merges. Never auto-merge, bypass protection or infer approval.
- Never overwrite existing images without permission; explain bulk replacements in advance.
