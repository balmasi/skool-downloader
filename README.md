# 🎓 Skool Downloader

A robust, platform-independent CLI tool to create local, offline backups of your [Skool.com](https://skool.com) courses. 

This tool downloads video content, localizes images, preserves course attachments, and generates a navigable, styled HTML structure that mirrors the online classroom.

## ✨ Features

- **🚀 Smart Binary Management:** Ships the correct `ffmpeg` for your OS (Windows, macOS, Linux) and architecture (Intel, Apple Silicon ARM, Linux ARM) as an install-time dependency, and downloads `yt-dlp` on first run. If the bundled `ffmpeg` cannot be installed, an `ffmpeg` on your `PATH` is used instead.
- **📹 High-Quality Video:** Downloads the highest available quality and applies `+faststart` for instant browser playback.
- **📄 Asset Localization:** Downloads all lesson images locally and rewrites HTML paths for true offline 100% viewing.
- **📎 Resource Preservation:** Automatically fetches course attachments (PDFs, DOCX, etc.) via Skool's API.
- **🔗 Linked Document Backup:** Links in lesson resources and lesson text are saved too. Google Docs become `.docx` and `.pdf`, Google Sheets become `.xlsx`, Google Slides become `.pptx` and `.pdf`, public Drive files and folders are downloaded, and Miro boards are saved as an overview image, a readable zoomed-in image per board area, and a text file with every note on the board. Google files linked from inside a saved Google Doc are saved one level deep. Every other link (tools, referral links) is recorded with its exact URL in the lesson page and in `links.json`.
- **🎯 Single Lesson Mode:** Download a whole course or just a single lesson using a specific URL.
- **🛠 Interrupted Download Recovery:** Skips already downloaded files and includes a tool to regenerate the index page.
- **♻️ Self-Updating `yt-dlp`:** Checks once a day for a newer `yt-dlp` and installs it before downloading, so video sites that change how they serve media keep working. The previous copy is kept for a one-command rollback.

## 🛠 Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/)

**Note:** No system-wide installation of `yt-dlp` or `ffmpeg` is required. `ffmpeg` arrives with `npm install`, and `yt-dlp` is fetched on first run into a per-user cache folder, so it is downloaded once no matter which directory you run the tool from:

| Platform | Location |
| --- | --- |
| macOS | `~/Library/Caches/skool-downloader/bin` |
| Linux | `~/.cache/skool-downloader/bin` |
| Windows | `%LOCALAPPDATA%\skool-downloader\bin` |

If `XDG_CACHE_HOME` is set, it wins on every platform. Set `SKOOL_DOWNLOADER_CACHE_DIR` to choose the folder yourself; it overrides everything else. Your `downloads/`, `.auth/` and `cookies.txt` stay in the directory you run the tool from.

`ffmpeg` is what merges the separate video and audio streams that most high-quality sources deliver, so it is required for video downloads. It installs automatically. If that install is blocked (an offline machine, a restrictive proxy, or an unsupported platform), install `ffmpeg` yourself and the tool will pick it up from your `PATH`:

```bash
# macOS
brew install ffmpeg
# Windows
winget install Gyan.FFmpeg
# Linux
sudo apt install ffmpeg
```

## 🚀 Getting Started

### 1. Installation

```bash
git clone https://github.com/balmasi/skool-downloader.git
cd skool-downloader
npm install
```

### 2. Authentication

Skool uses secure authentication. This tool uses a manual login flow to capture your session safely.

```bash
npm run login
```
*A browser window will open. Log in to your Skool account. Once you see your dashboard, the script will save your session and close the browser.*

### 3. Using NPX

This package is published on npm, so you can run the CLI without installing anything locally:

```bash
npx skool-downloader
```

If you prefer to stay completely local (and allow offline development), run `npm install` once and use `npm run skool` as shown below.

If you prefer to stay completely local (and allow offline development), run `npm install` once and use `npm run skool` as shown below.

### 3. Downloading a Course

To download an entire classroom:

```bash
npm run skool https://www.skool.com/your-community/classroom/course-id
```

To download **all courses** in a community classroom:

```bash
npm run skool https://www.skool.com/your-community/classroom
```

To download **multiple courses** interactively:

```bash
npm run skool
```
Then choose **Download multiple courses** and select the courses you want.

You can also run `npx skool-downloader` to enter the same interactive menu.

To download only a **single lesson**:

```bash
npm run skool "https://www.skool.com/your-community/classroom/course-id?md=lesson-id"
```

To leave out parts of a classroom, pass a case-insensitive pattern. Both flags can be repeated:

```bash
# Skip whole courses (community URL only)
npm run skool https://www.skool.com/your-community/classroom -- --skip-course "\[2025\]"
# Skip modules by title
npm run skool https://www.skool.com/your-community/classroom/course-id -- --skip-module "accountability"
```

If two courses in a community have the same title, the second one is saved as `Course Name (course-id)` so they do not overwrite each other.

## 📁 Output Structure

The tool creates a `downloads/` folder with the following structure:
```text
downloads/
└── Community Name/
    └── Course Name/
        ├── index.html (Master navigation page)
        └── 1-Module Name/
            ├── 1-Lesson Title/
            │   ├── index.html (The lesson page)
            │   ├── video.mp4
            │   ├── assets/ (Localized images)
            │   ├── links.json (Every link, its type, and its saved copies)
            │   ├── lesson.json (Lesson metadata, video source, any errors)
            │   └── resources/ (Attachments and saved Google/Drive/Miro copies)
            │       └── linked-from/ (Google files linked inside a saved doc)
            └── ...
```

## 🔧 Advanced

### Keeping `yt-dlp` current

`yt-dlp` is only as good as its extractors, and those break whenever a video
site changes how it serves media. An old copy fails with errors such as
`HTTP Error 403: Forbidden` or `Requested format is not available`.

The tool handles this by itself. Before the first lesson of a run it looks at
the installed version, and if that build is more than 30 days old it checks
GitHub for a newer release and installs it. The check runs at most once a day,
and never more than once per run. If GitHub cannot be reached, the run
continues on the copy you already have.

To update by hand:

```bash
npm run skool update
# or, if installed globally
skool update
```

Each update keeps the copy it replaced. If a new `yt-dlp` release behaves worse
than the old one, go back to it:

```bash
skool update --rollback
```

To turn the automatic check off, set `SKOOL_NO_YTDLP_UPDATE=1`. You can still
run `skool update` when you want to.

### Regenerating the Index
If you manually move files or skip lessons, you can regenerate the master `index.html` file based on the current contents of your `downloads/` folder:

```bash
npm run regenerate-index
```

## 🛡 Disclaimer

This tool is for **personal backup and offline viewing purposes only**. Please respect the content creators' terms of service and intellectual property rights. Do not distribute downloaded content without permission.

## 📄 License

This project is licensed under the **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)** license. See `LICENSE` for the full legal code.

## Security hardening (2026-12)

- yt-dlp is called with all options first and the video URL after a `--` separator, only for http(s) or `wistia:` URLs, so a remote value can no longer be parsed as an option. `--no-check-certificates` was removed.
- The yt-dlp binary is only downloaded from `github.com` or `*.githubusercontent.com` over https, and is checked against the release's `SHA2-256SUMS` before it is run.
- Course, module, lesson and resource names go through one shared `sanitizeName`, and output paths are checked with `assertInside` so a title cannot write outside the download folder.
- The `.auth` folder is created with mode 0700, and `storage_state.json` and `cookies.txt` with mode 0600 (not applied on Windows).
- Every remote-derived string in the generated index and lesson pages is HTML-escaped, and links are limited to http(s), mailto or relative paths.
- Generated pages carry a Content-Security-Policy that disables scripts, so scripts inside saved lesson HTML do not run.
- Rich-text rendering escapes image `src` and `alt`, clamps heading levels and list start numbers, and filters link targets.
- Images are only localised from public http(s) hosts; localhost, private, link-local and IPv6-literal addresses are skipped.
