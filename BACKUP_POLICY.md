# Wasgij backup policy

Approved 2026-12-23. GitHub `Matt-Owen-81/wasgij` is authoritative for inventory, catalogue, enhanced full-resolution images and collection status. Private Google Drive holds independent backups and original photographs. Website derivatives are not archival masters.

## Schedule and retention

| Asset | Frequency | Retain |
|---|---|---|
| ZIP of main | Monthly if changed | Latest three distinct snapshots |
| Complete available Git bundle | Quarterly if refs change | Latest two distinct bundles |
| Annual ZIP and bundle | December | Latest two annual recovery points of each type |
| Camera originals and legacy collection | On acquisition / existing | Permanent |
| Audit reports | Every run that reaches reporting | Permanent |
| Documentation | On change | Current version |
| Offline backup | Quarterly | Latest verified copy |

Annual recovery points may overlap rolling copies; do not duplicate identical files. Preserve the union of both retention sets, including older annual points outside the rolling set. An unchanged annual run may designate an existing backup using its annual audit report. January, February, April, May, July, August, October and November use Monthly mode; March, June and September use Quarterly; December uses Annual. Annual mode includes a Git restoration test.

## Capacity and removal

For the 15 GB shared account allowance: below 9 GB normal; 9–12 GB review growth and retention; 12–13.5 GB review redundant copies and capacity; at or above 13.5 GB resolve capacity before the next backup. Check actual account usage, including bin and unrelated data. Never sacrifice original photographs to meet quota.

Before removal, confirm newer verified backups, compare cloud SHA-256 against audit, protect annual recovery points and obtain explicit owner approval. Move only approved files to the bin; do not empty it automatically. The script never removes retained backups. Retain all audit reports, including failures. Record cloud verification separately; local success is not cloud success.

## Original photographs

Preserve every new camera original before enhancement in private `Original Camera Photos/Box` or `Original Camera Photos/Puzzle`. Retain format, resolution, colour profile and metadata; rename only for identification. Use archive naming conventions with original extension; distinguish multiple source shots with `(Source 01)`, `(Source 02)` etc. Reserve Puzzle1, Puzzle2 etc. for separate completed puzzles. Retain previous originals and the Legacy Collection unchanged. Export enhanced public photographs at maximum useful resolution, JPEG quality 95–100%, embedded sRGB, without sensitive location metadata. Confirm original preservation during draft PR review.

Offline storage remains to be established. Git bundles preserve available Git objects and refs, not GitHub service settings, issues, PR discussions or Actions history. No automatic GitHub writes or merges are authorised.
