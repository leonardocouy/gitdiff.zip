# 4. Measure initial load and video creation separately

The home page is a form and one fixed-size image. Public answers, navigation and metadata are static HTML. The example includes a synthetic transcript. Astro emits file-format HTML so each link, canonical URL and sitemap entry uses the same extensionless path.

Personal review loads the renderer. The public example starts with a static poster and defers the renderer until play or seek. It loads the MP4 encoder on save. This keeps media work outside the entry page. The preview only redraws a frame when the frame index changes. A physical-device export remains a separate release check.

Use three Lighthouse runs per route and device. The median gives a stable performance signal. Save all reports, fail on missing audits and inspect outliers. The [quality guide](../agents/quality.md) lists commands and limits.

Serve crawlable local audit builds on loopback. Keep public previews out of search with both page metadata and robots rules. Only a confirmed production origin belongs in a launch build.
