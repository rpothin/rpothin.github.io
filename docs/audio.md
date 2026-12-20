# Audio deep dives

The site displays an `AudioPlayer` above a post when its frontmatter contains `audioUrl`. New audio should be hosted as a **GitHub Release asset** in this public repository, rather than committed to Git. The player accepts an HTTPS URL; the content build carries it into the post metadata.

## Publishing new audio

1. Prepare an MP3 with a unique, descriptive filename and provide a transcript where appropriate. Do not put the audio in `content/` or `public/`.
2. Use the repository's public `audio` release. If it does not exist, create it once, targeting `main`:

   ```bash
   gh release create audio --repo rpothin/rpothin.github.io --target main --latest=false --title "Blog audio" --notes "Audio files for blog posts."
   ```

   Confirm an existing release is published, not a draft, before using it. Creating a release also creates its tag if needed. If an `audio` tag already exists, check what it points to before creating the release.
3. Upload the file from outside the repository. Do not overwrite or delete an asset already referenced by a published post; use a new filename instead.

   ```bash
   gh release upload audio /path/to/my-deep-dive.mp3 --repo rpothin/rpothin.github.io
   gh api repos/rpothin/rpothin.github.io/releases/tags/audio --jq '.assets[] | {name, browser_download_url}'
   ```

4. Copy the uploaded asset's **`browser_download_url`** into the post, not the release page or API URL:

   ```yaml
   audioUrl: https://github.com/rpothin/rpothin.github.io/releases/download/audio/my-deep-dive.mp3
   ```

   Keep the returned URL unchanged, including any URL encoding. An absolute HTTPS URL avoids resolving against a post route. `audioUrl` remains optional.
5. Before publishing the post, open that exact URL in a private browser session and confirm it is publicly accessible. Build and preview the site, then test play, pause, duration, and seeking in the actual player. A download alone does not establish that playback and seeking work. If the asset or player fails, fix the hosting issue before publishing the reference.

GitHub serves release downloads via redirects; the release and its assets must remain public and available. Deleting a release or asset, changing a filename, or hitting service limits can break playback. GitHub Release assets have [documented size and count limits](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases#storage-and-bandwidth-quotas); verify current limits before uploading. MP3 has broad browser support; other formats, such as M4A, Opus, and OGG, vary by browser.

Use MP3 for the best browser compatibility. M4A/AAC is widely supported in modern browsers; OGG Vorbis and Opus in WebM have more limited Safari support. Verify the chosen file in the browsers your readers use.

## Existing audio and repository guard

The four existing MP3/M4A files under `content/posts/` remain tracked and keep their current `/content/posts/...` URLs. The content build copies them to `public/content/`; do not place source files directly in that generated, ignored directory. Their existing Git blobs add clone and history cost. A normal removal or move does **not** remove those blobs from history; do not rewrite history or force-push without measuring the benefit and coordinating the change. Git LFS is not an alternative for Pages-served audio: [GitHub Pages does not support Git LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage).

Run `npm run check:audio` after staging changes. The independent audio CI workflow also checks the tracked index on pull requests and pushes to `main`; preventing merges on failure requires a repository ruleset or branch protection that makes this check required. It rejects audio blobs larger than **5 MiB**, except the exact paths and blob IDs of the four existing files. Replacing a legacy file with another large blob is therefore rejected too. This is a safety net, not permission to commit smaller new recordings: use releases for all new audio. The check covers common audio-only extensions (AAC, AIFF, FLAC, M4A, MP3, OGA, OGG, Opus, WAV and WMA); it does not identify audio stored under other extensions or inside video containers such as WebM. It checks staged/tracked content, not unstaged or untracked files.

## Troubleshooting and accessibility

| Symptom | Check |
| --- | --- |
| Player does not appear | Confirm `audioUrl` is in the post frontmatter and rebuild the content. |
| Audio does not load | Check the exact asset URL in a private browser and confirm the release is public and the asset still exists. For legacy paths, confirm the tracked file exists under `content/`. |
| Duration or seeking fails | Test the format and response in the target browser, including redirects and range requests; use a compatible MP3 and verify the actual player. |

The player has a labelled region, labelled play/pause button and seek control, and a time display excluded from live announcements. Provide a transcript for content-heavy narration.
