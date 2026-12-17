# Chengkun Li’s academic homepage

This Jekyll site serves the [homepage](https://chengkunli96.github.io/) and a chronological publication list.

## Local preview

With Ruby and Bundler installed, run `bundle install` and then `bundle exec jekyll build`.
Open `_site/index.html` or `_site/publications.html` directly. Development builds embed the styles, fonts, scripts, CV and preview images so file viewers can render a page in isolation. Keep the entire `_site` folder together to navigate between pages and view full-size figures.

Production builds use separate assets and enable the visitor map. Run `bundle exec ruby _tests/preview.rb` to check both builds.

## Editing

- Edit the biography, positions, education, contact details and honors in `_data/profile.yml`.
- Recent News shows only items marked `kind: acceptance` in `_news/`. Use the acceptance month for `date` (shown as MM/YY) and include the conference year in the title. The home page limits are in `_data/display.yml`.
- Add one Markdown file per paper in `_publications/YYYY/`. Use a quoted `pub_date` for the display year and `selected: true` for featured work. Set `under_review: true` for submissions to put them in a separate section on the full list. Use `published: false` to keep a record off the site. Optional `preview` images load inline. The full `cover` opens on demand.
- Selected papers appear newest first by `pub_date`, then by `date` within each year. For a featured submission, set `under_review: true` and use the preprint date for sorting. The submission keeps its review label and does not count toward `num_selected`.
- Add Project and Code URLs to the paper’s `links` mapping to show them on its publication card.
- The downloadable English CV is `assets/docs/resume_chengkun.pdf`. Update it separately when changing the profile.

## Credits

The internship logos are the site icons from [Dexforce](https://dexforce.com/), [YInwang](https://www.yinwang.com/cn/) and [RoboScience](https://www.robosci.com/).

Publication images come from the following papers and author resources.

- GeoTexGS uses the original JPEGs from Figure 2 on page 6 of the AAAI camera-ready paper. Views 1–4 show the liver and kidney, and views 5–8 show the skull. The two methods share the same full image for view 8 in the source PDF, but have separate detail images. Drag any slice to move all eight dividers, or open the comparison for keyboard controls and the paper’s detail crops.
- [Concept Control](https://openreview.net/forum?id=97ord3tPeP) uses Figure 1 on page 3 of the ICLR submission.
- [Label-aware Gaussian Splatting](https://github.com/rainlee3d/LAGS/blob/895ece44d1d0210a80809d7c5781b5389982af59/assets/teaser.png) uses the authors’ project teaser.
- Retrieval-Augmented Manipulation uses the author-supplied overview figure (`overview.pdf`).
- [ReEnact](https://arxiv.org/pdf/2612.01632#page=1) uses Figure 1 on page 1.

Adapted from [Shitong Luo’s academic homepage](https://github.com/luost26/academic-homepage) under the MIT license. Inter and JetBrains Mono are bundled with their OFL licenses in `assets/fonts/`. The [Font Awesome brand icons](https://fontawesome.com/license/free) are embedded as SVG symbols under CC BY 4.0.

The [GSR² teaser](https://github.com/chengkunli96/GSR2/blob/d7d50cda1d9bf751f09c8806c59e07331288372b/assets/teaser-2x6.gif) by Li et al. shows renderings of [C3VD](https://durrlab.github.io/C3VD/) by Bobrow et al. ([CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)) and [SCARED](https://endovissub2019-scared.grand-challenge.org/) (EndoVis 2019). The card uses a resized animated WebP of the same sequence. Open the figure to see the original GIF.
