# lifemeetscode.nl

A Jekyll site on GitHub Pages. `.github/workflows/site.yml` refreshes the videos and newsletter every day at 8:00 (Amsterdam time) and publishes the page.

## What to edit

| What | Where |
| --- | --- |
| Book reviews | `_data/reviews.yml` |
| Projects | `_data/projects.yml` |
| What's on my desk | `_data/gear.yml` |
| Topics (playlists) | `_data/playlists.yml` |
| Links, email, CV | `_config.yaml` |
| Everything else | `index.html` |

`_data/feeds.json` is generated, so don't edit it by hand. To show a new video right away, press **Run workflow** in the repository's Actions tab.

## Run it locally

```bash
node scripts/update-feeds.mjs
bundle exec jekyll serve
```
