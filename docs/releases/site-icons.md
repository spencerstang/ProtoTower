# ProtoTower site icons

The header's three layers now appear on a violet tile in browser tabs and search metadata.
The source is `apps/web/public/favicon.svg`. Keep the public filenames stable. Export the
96 px PNG and the 16, 32, 48 and 96 px ICO frames from that source. The 180 px Apple touch
icon uses the same drawing with a square background so the device can mask the corners.

Check the homepage icon links and fetch all four assets anonymously on staging and
production. Verify the MIME types, sizes and small-scale contrast. Search providers choose
when to refresh their cached icons. No database changes or secrets are required for the
icons. Revert the metadata and assets together through the normal web release process.
