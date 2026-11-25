# Skool Downloader - Developer Onboarding

## Project Goal & Context
The goal of this project is to provide a robust, platform-independent tool for creating local, offline backups of Skool.com courses. This includes downloading video content, localizing images, and generating a navigable HTML structure that mirrors the online classroom.

## Technical Architecture

### Core Tech Stack
- **TypeScript / Node.js**: Modern ESM environment.
- **Playwright**: Used for scraping and the initial manual authentication flow.
- **yt-dlp**: Handled via `yt-dlp-wrap`. It's downloaded on first run into a per-user cache folder (`resolveCacheDir()` in `src/downloader.ts`, override with `SKOOL_DOWNLOADER_CACHE_DIR`) to avoid system-wide installations. It is deliberately not stored under the current directory or the package root. The binary is kept current automatically; see **Keeping yt-dlp current** below.
- **Axios**: For direct asset (image) downloads.

### Key Technical Strategies
1. **Source of Truth (`__NEXT_DATA__`)**:
   Instead of fragile DOM scraping, the tool extracts the `__NEXT_DATA__` JSON block from Skool's page source. This contains the structured course hierarchy, lesson metadata, and direct video links.
2. **Manual Authentication**:
   A script (`npm run login`) opens a browser for manual login, then captures the `storage_state.json`. 
3. **Cookie Conversion**:
   The tool automatically converts Playwright's JSON cookies into the **Netscape format** (`cookies.txt`) required by `yt-dlp` to access private course videos.
4. **Rich Text Parsing**:
   Skool uses TipTap/ProseMirror for lesson content. The scraper includes a parser (`parseTipTap`) to convert the stringified JSON content back into clean, localizable HTML.
5. **Asset Localization**:
   The `Downloader` class identifies `<img>` tags, downloads the images into a local `assets/` folder, and rewrites the HTML sources before saving.
6. **Native Video Extraction**:
   Skool's native Mux player requires a "play" click to generate authenticated HLS manifest URLs. The scraper simulates this interaction and monitors performance entries to extract the signed `.m3u8` link.
7. **Resource/Attachment Downloads**:
   Course attachments (PDFs, DOCX, etc.) are downloaded using direct API calls to `https://api2.skool.com/files/{file_id}/download-url?expire=28800`. This is more reliable than DOM interaction and returns signed CloudFront URLs for downloading.
8. **Keeping yt-dlp current**:
   A pinned yt-dlp rots, because its value is almost entirely in extractors that break when a video host changes (issue #14). `Downloader.init()` reads the installed version, which is a release date, and if it is older than `STALE_AFTER_DAYS` it compares against the newest GitHub release and installs it. A stamp file (`.yt-dlp-check.json`) limits this to one check per day; `init()` is memoised, so it is also at most once per run. Three rules matter when changing this code:
   - The update **blocks** the run instead of happening in the background. A background refresh would leave the current run on the binary that is already broken, which is the failure being fixed.
   - A download is written to a `.tmp` path and executed there before it is renamed into place. `YTDlpWrap.downloadFromGithub` is not used: it writes the response body before checking the status code, and attaches no error handler to the write stream, so a 404 or a read-only folder yields a corrupt binary or an uncaught exception. `downloadFile()` in `src/downloader.ts` replaces it.
   - A failed update must never fail a download. Everything except an unusable binary is caught, logged and continued past.

   The copy being replaced is kept as `yt-dlp.prev` for `skool update --rollback`. `SKOOL_NO_YTDLP_UPDATE=1` switches the automatic check off.
9. **Linked Document Backup (`src/external.ts`)**:
   External resources and links in the lesson text are passed to `LinkArchiver`. It classifies each URL (`classifyLink`) and saves what can be saved without signing in:
   - Google Docs → `.docx` + `.pdf`, Sheets → `.xlsx`, Slides → `.pptx` + `.pdf`, through the public `export` endpoints.
   - Drive files through `drive.usercontent.google.com/download`; Drive folders are listed through `embeddedfolderview` (no Drive API needed).
   - Miro boards through Miro's own Web SDK, which the board page loads even for anonymous viewers (the accessibility outline is empty for them). `miro.board.get()` gives every item's bounds and text; items are grouped into content areas so a stray far-away item does not shrink the rest. `miro.board.viewport.set()` moves the camera tile by tile at 0.35–1 px per board unit (max 30 tiles, 150 s), and ffmpeg stitches each area. Output: `<name>.miro.png` (overview), `<name>.miro-N.png` (one readable image per area) and `<name>.miro.md` (all board text). The `.md` is written last and marks a finished capture. Without the SDK only the overview is saved.
   - Video pages (Loom, YouTube, Wistia media, ...) through yt-dlp.
   - Links inside a saved Google Doc are read from its HTML export and Google files among them are saved under `resources/linked-from/` (depth set by `nestedDepth`, default 1).
   
   Google returns its sign-in page with HTTP 200 for private files, so every export is checked for `text/html` before it is written. One document linked several times in a lesson is saved once. All results go to `links.json` and a "Links & Saved Documents" section on the lesson page. Referral links are kept verbatim; they are never fetched.
10. **Wistia account links**: `<account>.wistia.com/medias/<id>` redirects to a sign-in page. `normalizeVideoUrl()` rewrites it to `wistia:<id>`, which yt-dlp fetches through the public embed.
    **Supercut share links** crash yt-dlp's generic extractor. `resolveSupercutPlaylist()` reads the HLS playlist path and signing token from the page's React Router state and builds a signed master playlist URL. The URL is several KB long and its signatures expire after about two hours, so it is resolved right before the download and passed to yt-dlp through a `-a` batch file. Do not hand it to ffmpeg directly: ffmpeg's HLS reader truncates URLs at about 4 KB.
11. **High-Performance Downloads**:
   The downloader is optimized with `-N 16` for parallel fragment fetching and `ffmpeg` post-processing (`+faststart`) for instant in-browser playback.

## Project Structure
- `src/auth.ts`: Handles the manual login flow and cookie conversion.
- `src/scraper.ts`: Navigates the course tree and parses lesson metadata from Next.js state.
- `src/downloader.ts`: Wrapper for `yt-dlp` and logic for image localization and resource downloads.
- `src/external.ts`: Saves linked Google Docs/Sheets/Slides, Drive files and folders, Miro boards and linked videos; records all other links.
- `src/cli.ts`: Interactive CLI entry point (login, download course, download single lesson, regenerate index, update yt-dlp). Uses Listr2 to run lesson downloads concurrently with per-lesson status output.
- `src/index.ts`: Core download orchestrator. Handles course parsing, output path resolution, lesson processing, and manifest/index generation. Exposes callbacks + task runner hooks for the CLI.
- `src/progress.ts` / `src/progress-runtime.js`: Offline progress tracking. `progress-runtime.js` runs in the browser and is copied as `progress.js` into each course and community folder; each course also gets a `progress-data.js` with its ordered lesson list. Progress is stored in `localStorage`, keyed by Skool lesson ID.
- **Single Lesson Extraction**: The tool detects `?md=` or `?lesson=` in the input URL to download only a specific lesson instead of the entire course, and reports the exact destination path.
- **Native Video Handling**: Automates interaction with the Mux player to capture signed tokens.
- **Resource Downloads**: Uses direct API calls to fetch signed download URLs for attachments, stored in `resources/` folder within each lesson.
- `bin/skool.js`: The published CLI shim. The `yt-dlp` binary lives in the per-user cache folder, not here.


- **ffmpeg Requirement**: `yt-dlp` requires `ffmpeg` to merge high-quality video and audio streams (especially for YouTube 1080p+). To keep the project platform-independent, consider adding a local `ffmpeg` binary or a managed package like `@ffmpeg-installer/ffmpeg`.
- **Rate Limiting & Detection**: Skool may implement rate limiting. The current implementation uses a fixed delay between navigations, but for very large courses, further randomization or human-like interaction patterns should be implemented in `scraper.ts`.
- **Local Chromium**: Playwright currently uses the system cache for browser binaries. For a 100% self-contained folder, configure `PLAYWRIGHT_BROWSERS_PATH=0` in `.env` to force local installation.
- **Internal Link Mapping**: Lesson content often contains links to other lessons or attachments. These are currently absolute URLs. A post-processing step could map these to the local file structure for a fully isolated backup.

## Key Resources
- [yt-dlp Documentation](https://github.com/yt-dlp/yt-dlp): Essential for understanding header requirements and cookie imports.
- [Skool Scraping Insights](https://blog.devinschumacher.com/how-to-download-skoolcom-videos-wget): Background on the `md` parameter and `__NEXT_DATA__` structure.
