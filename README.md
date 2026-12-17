# Jeff Filmz website

Static site, edited through Pages CMS, hosted on Cloudflare Pages.

## Cloudflare Pages settings
- Framework preset: None
- Build command: `node build.js`
- Build output directory: `dist`

## How editing works
Everything you edit in Pages CMS is saved as files in `content/`. On every save, Cloudflare runs `build.js`, which merges those files into the pages and publishes them (usually within a minute or two).

## Files
- `index.html`, `contact.html`: page layouts
- `styles.css`, `main.js`: look and behaviour
- `content/settings.json`: site-wide text, logo, hero video, services, social links, form key
- `content/projects/*.json`: one file per portfolio project
- `uploads/`: images and the short hero video
- `.pages.yml`: tells Pages CMS which fields to show

## Contact form
Uses Web3Forms (free). Paste your access key into "Contact form access key" in Site settings.

## Videos
Portfolio videos: upload to YouTube or Vimeo and paste the page link into the project. Hero video: a short MP4 (under about 10 MB) uploaded in the CMS. Do not put long videos in this repository.
