# Matteo Magnini’s academic website

The site is built with Jekyll and published from `master` on GitHub Pages.

## Develop locally

Use Ruby and Bundler, or the included Docker configuration.

```sh
bundle install
bundle exec jekyll serve
```

Jekyll builds from the checked-in generated files. A CV checkout is only needed
to refresh the academic records.

## Academic records

Maintain publications, talks, teaching, projects, visits and supervision in
[the CV repository](https://github.com/MatteoMagnini/cv). GitHub Actions checks
for changes daily at 05:23 UTC and can also be run manually with **Sync CV and
check website**. Each run uses one CV checkout, generates the same bibliography
as the CV and validates the site with Jekyll before pushing any changes.
The workflow reuses `DEPLOYMENT_TOKEN` if configured. Otherwise, it requests a
Pages build after the push using the repository token. GitHub can pause
scheduled workflows after 60 days of inactivity in a public repository.

To refresh locally with a checkout of the CV:

```sh
gem install bibtex-ruby
python -m pip install -r scripts/cv-requirements.txt
(cd ../cv && ruby publications_scraper.rb --website-json publications.json)
python scripts/sync_cv.py ../cv
bundle exec jekyll build
```

The generated artifacts are `_data/academic.json`, `_data/talk_locations.json`
and the Markdown collections
under `_publications/`, `_talks/` and `_teaching/`. The homepage counts talks
delivered (including online talks), appointments that have started and one
record per publication, project, visit or thesis. Materials-only contributions
and scheduled courses appear in their respective archives.

Edit research descriptions and profile links in `_data/portfolio.yml` and
website resources in `_students/`. Coordinates for new in-person talk
locations are maintained in `talk_locations.json` in the CV repository. Until coordinates are available, the talk
remains visible in the timeline and filters. The map uses Leaflet 1.9.4, Leaflet.markercluster 1.5.3 and
Natural Earth 1:110m land data from World Atlas 2.0.2. Both are served locally.

The site builds on [Academic Pages](https://academicpages.github.io/) and
[Minimal Mistakes](https://mademistakes.com/work/minimal-mistakes-jekyll-theme/).
