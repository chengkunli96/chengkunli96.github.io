# Local HTML viewers may render only the document and discard its base URL.
# Embed the small presentation assets, leaving full-size research media on demand.
require "base64"

module LocalPreview
  TYPES = {
    ".woff2" => "font/woff2", ".svg" => "image/svg+xml", ".jpg" => "image/jpeg",
    ".png" => "image/png", ".webp" => "image/webp", ".pdf" => "application/pdf"
  }.freeze

  def self.assets(site)
    assets = {}
    profile = site.data.fetch("profile")
    files = [profile["portrait_url"], profile["cv_link"], "assets/images/etc/prompt.svg"]
    site.static_files.each do |file|
      path = file.relative_path.delete_prefix("/")
      next unless files.include?(path) || path.start_with?("assets/fonts/", "assets/images/badges/", "assets/images/previews/")
      mime = TYPES[file.extname]
      next unless mime
      assets[path] = "data:#{mime};base64,#{Base64.strict_encode64(File.binread(file.path))}"
    end
    css = File.read(site.in_source_dir("assets/css/global.css"))
    assets["css"] = css.gsub(%r{\.\./fonts/[\w.-]+\.woff2}) { |url| assets.fetch(url.sub("..", "assets")) }
    assets["js"] = File.read(site.in_source_dir("assets/js/common.js"))
    assets
  end
end

Jekyll::Hooks.register :site, :pre_render do |site|
  site.data["preview"] = LocalPreview.assets(site) if Jekyll.env == "development"
end
