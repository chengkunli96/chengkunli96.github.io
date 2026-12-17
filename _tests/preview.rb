# Run with "bundle exec ruby _tests/preview.rb".
# A file viewer can load one HTML document without access to sibling files.
require "jekyll"
require "tmpdir"

Dir.mktmpdir do |tmp|
  %w[development production].each do |env|
    ENV["JEKYLL_ENV"] = env
    site = Jekyll::Site.new(Jekyll.configuration("destination" => tmp, "quiet" => true))
    site.process
    publications = site.collections.fetch("publications").docs
    manuscripts = publications.select { |paper| paper.data["under_review"] }
    %w[index.html publications.html].each do |name|
      html = File.read(File.join(tmp, name))
      ids = html.scan(/\sid="([^"]+)"/).flatten
      abort "#{name} contains duplicate IDs" if ids.uniq.size != ids.size
      anchors = html.scan(/\shref="#([^"]+)"/).flatten
      missing = anchors - ids
      abort "#{name} contains broken links to #{missing.join(', ')}" unless missing.empty?
      if name == "index.html"
        by_slug = publications.to_h { |paper| [paper.data.fetch("slug"), paper] }
        featured = html.scan(/<article class="panel paper" id="paper-([^"]+)">/).flatten.map { |slug| by_slug.fetch(slug) }
        sort_keys = featured.map { |paper| [paper.data.fetch("pub_date"), paper.date] }
        abort "Selected papers should be newest first" unless sort_keys == sort_keys.sort.reverse
        limit = site.data.fetch("display").fetch("homepage").fetch("num_selected")
        expected = publications.count { |paper| paper.data["selected"] && !paper.data["under_review"] }
        actual = featured.count { |paper| !paper.data["under_review"] }
        abort "Incorrect number of selected publications" unless actual == [limit, expected].min
        dates = html.scan(/<time datetime="(\d{4})-(\d\d)">([^<]+)<\/time>/)
        abort "Expected one month per news item" unless dates.size == html.scan('class="news-item"').size
        dates.each do |year, month, label|
          abort "Incorrect news month #{label}" unless label == "#{month}/#{year[-2..]}"
        end
      end
      figures = html.scan(/<a class="preview" href="([^"]+)"/).flatten
      abort "#{name} has a paper without a figure" unless figures.size == html.scan('class="panel paper"').size
      figures.each do |path|
        abort "Missing paper figure #{path}" unless File.file?(File.join(tmp, path))
      end
      html.scan(/<div class="comparison">(.*?)<\/a>/m).each do |(grid)|
        pairs = grid.scan(/<span class="slice">(.*?)<\/span>/m).flatten
        abort "Expected two rows of four slices" unless pairs.size == 8
        pairs.each_with_index do |pair, index|
          images = pair.scan(/<img src="([^"]+)" data-detail="([^"]+)"/)
          abort "Each slice needs two methods" unless images.size == 2
          images.zip(%w[geotexgs clipgs]).each do |(view, detail), method|
            stem = "assets/images/previews/geotexgs/#{method}-#{index + 1}"
            ["#{stem}.jpg", "#{stem}-detail.jpg"].zip([view, detail]).each do |path, src|
              abort "Missing comparison image #{path}" unless File.file?(File.join(tmp, path))
              url = env == "development" ? site.data["preview"].fetch(path) : path
              abort "Incorrect comparison image #{path}" unless src == url
            end
          end
        end
      end
      papers, review = html.split('<section id="under-review">', 2)
      manuscripts.each do |paper|
        slug = paper.data.fetch("slug")
        if name == "index.html" && paper.data["selected"]
          card = html[/<article class="panel paper" id="paper-#{Regexp.escape(slug)}">.*?<\/article>/m]
          abort "#{slug} missing or unlabeled in selected papers" unless card&.include?('class="venue">Under review')
          next
        end
        abort "#{slug} listed as published" if papers.match?(/id="(?:paper|publication)-#{Regexp.escape(slug)}"/)
        if name == "publications.html" && !review&.include?(%{id="publication-#{slug}"})
          abort "#{slug} missing from Under review"
        end
      end
      if env == "development"
        refs = html.scan(/<(?:img|script|link)\b[^>]*?\s(?:src|href)="([^"]+)"/).flatten
        refs.concat(html.scan(/url\(["']?([^"')]+)/).flatten)
        # Local SVG gradients and patterns use url(#id), without a network request.
        missing = refs.reject { |url| url.start_with?("data:") || (url.start_with?("#") && ids.include?(url[1..])) }
        abort "#{name} still loads #{missing.join(', ')}" unless missing.empty?
        abort "#{name} lacks layout" unless html.include?(".layout {")
        abort "#{name} lacks portrait" unless html.match?(/class="portrait" src="data:image\//)
      else
        abort "#{name} shipped embedded previews" if html.include?("data:image/")
        abort "#{name} lost stylesheet" unless html.include?('href="assets/css/global.css"')
      end
      puts "#{env} #{name} OK"
    end
  end
end
