require 'govuk_tech_docs'
require 'json'
require 'pathname'
require 'yaml'
require 'date'
require 'digest'

# A direct Middleman build has the same public-data gate as the Node build.
# Network access belongs to the explicit trusted refresh step, never a visitor.
unless system('node', File.expand_path('../scripts/roadmap.mjs', __dir__), '--check',
              '--output', File.expand_path('data/roadmap.json', __dir__))
  raise 'Roadmap data is invalid. Run npm run roadmap:check from the repository root.'
end

unless system('node', File.expand_path('../scripts/audit-licences.mjs', __dir__), chdir: File.expand_path('..', __dir__))
  raise 'Licence evidence is out of date. Review the dependency inventory before building.'
end

# The official Tech Docs Template supplies Markdown rendering, code highlighting,
# component styles, page metadata and table-of-contents helpers.
GovukTechDocs.configure(self)
set :relative_links, true
activate :relative_assets
set :layout, :civica
set :css_dir, 'stylesheets'
set :js_dir, 'javascripts'
set :images_dir, 'images'

# Content hashes keep newly published HTML from reusing older cached styles or
# scripts. Supplied artwork keeps its original filename and byte identity.
configure :build do
  activate :asset_hash, exts: %w(.css .js)
end

# A separate identity must never publish upstream crown, logotype or font assets.
ignore 'assets/govuk/**'
ignore 'fonts/**'
ignore 'images/anchored-heading*'
ignore 'images/govuk-*'
ignore 'images/search-*'
ignore 'javascripts/application.js'
ignore 'javascripts/govuk_frontend.js'
ignore 'stylesheets/manifest.css'
ignore 'stylesheets/print.css'
ignore 'stylesheets/screen-old-ie.css'
page '*.json', layout: false
page '*.txt', layout: false
page '*.webmanifest', layout: false

# Example markup names icons as [[mdi:lightbulb]], [[mdi:lightbulb 40]] or
# [[mdi:lightbulb 24 active]]. They become inline SVG drawn from the Material
# Design Icons paths hosted in docs/icon-library, so no page loads icons from a CDN.
# The optional word picks a state colour from the theme (see example.css.scss).
MDI_ICONS = JSON.parse(File.read(File.join(__dir__, 'icon-library', 'mdi-paths.json'))).fetch('icons').freeze
MDI_STATES = %w(active inactive warning error success).freeze
def render_mdi_icons(html, id)
  html.gsub(/\[\[mdi:([a-z0-9-]+)(?: (\d+))?(?: ([a-z]+))?\]\]/) do
    name, size, state = Regexp.last_match.captures
    raise "Unknown icon #{name} in example #{id}" unless MDI_ICONS.key?(name)
    raise "Unknown icon state #{state} in example #{id}" if state && !MDI_STATES.include?(state)
    size ||= '24'
    classes = ['civica-icon', state && "civica-icon--#{state}"].compact.join(' ')
    %(<svg class="#{classes}" aria-hidden="true" focusable="false" width="#{size}" height="#{size}" viewBox="0 0 24 24"><path d="#{MDI_ICONS[name]}"></path></svg>)
  end
end

examples = Dir[File.join(__dir__, 'data', '*examples.yml')].sort.reduce({}) do |all, path|
  entries = YAML.safe_load(File.read(path), permitted_classes: [Date], aliases: false).fetch('examples', {})
  overlap = all.keys & entries.keys
  raise "Duplicate example IDs: #{overlap.join(', ')}" unless overlap.empty?
  entries.each do |id, entry|
    # A demonstration must not submit a GET request when JavaScript is absent.
    # The same normalised markup is used for the preview and displayed source.
    fragment = Nokogiri::HTML::DocumentFragment.parse(render_mdi_icons(entry.fetch('html'), id))
    fragment.css('form[data-demo-form]').each do |form|
      form.css('input, select, textarea, button').each do |control|
        next if control['disabled']
        control['disabled'] = 'disabled'
        control['data-demo-enable'] = ''
      end
      notice = Nokogiri::XML::Node.new('noscript', fragment.document)
      notice.content = 'This interactive form example needs JavaScript. No data is submitted.'
      form.add_child(notice)
    end
    if fragment.at_css('main') && !fragment.at_css('h1')
      heading = Nokogiri::XML::Node.new('h1', fragment.document)
      heading['class'] = 'govuk-visually-hidden'
      heading.content = entry.fetch('title')
      fragment.at_css('main').prepend_child(heading)
    end
    entry['has_main'] = !fragment.at_css('main').nil?
    entry['has_h1'] = !fragment.at_css('h1').nil?
    entry['html'] = fragment.to_html
  end
  all.merge(entries)
end
set :civica_examples, examples
ignore 'example.html'
examples.each_key do |id|
  raise "Unsafe example ID: #{id}" unless id.match?(/\A[a-z0-9-]+\z/)
  proxy "/examples/#{id}.html", '/example.html', locals: { example_id: id }, layout: false
end

# Components, Patterns and the two lexicons share one paged A to Z design. The
# first populated letter is the index page itself; every other populated
# letter, and 0-9, gets a page of its own from the same source.
set :az_lexicons, {}
set :az_letter_pages, []
ready do
  extend AzHelpers
  extend ComponentHelpers
  extend DesignSystemHelpers
  AzHelpers::AZ_SECTIONS.each do |section, info|
    az_extra_pages(section).each do |path, bucket|
      proxy path, info.fetch('path'), locals: { az_bucket: bucket, az_home: info.fetch('path').sub(%r{\A/}, '') }
      config[:az_letter_pages] << path.sub(%r{\A/}, '')
    end
  end
  sitemap.resources.select { |resource| resource.data.az_lexicon }.each do |resource|
    home = resource.destination_path
    registry = az_lexicon_registry(resource.render(layout: false))
    config[:az_lexicons][home] = registry
    registry[:populated].drop(1).each do |bucket|
      path = az_lexicon_page_for(home, bucket, registry[:populated])
      proxy '/' + path, '/' + home, locals: { az_bucket: bucket, az_home: home }
      config[:az_letter_pages] << path
    end
  end
end

helpers do
  def docs_path(path)
    Pathname.new(path).relative_path_from(Pathname.new('/' + current_page.destination_path).dirname).to_s
  end

  # Absolute address of the current page, used by the footer share and report links.
  def page_address
    'https://nathcymru.github.io/civica/' + current_page.destination_path
  end

  def encode_param(value)
    ERB::Util.url_encode(value)
  end

  def current_section
    current_page.data.section || current_page.url.split('/')[1] || 'home'
  end

  def palette_data
    JSON.parse(File.read(File.expand_path('../design-system/palettes.json', root)))
  end
end

# The page not found page is served by GitHub Pages at any depth beneath the
# site, so its relative asset and page links would break. Rewrite them to
# absolute paths from the site address once the build has finished.
after_build do
  path = File.join(config[:build_dir], '404.html')
  next unless File.exist?(path)
  base = '/civica/'
  document = Nokogiri::HTML(File.read(path))
  relative = ->(value) { value && !value.empty? && !value.match?(%r{\A(?:[a-z][a-z0-9+.-]*:|/|#)}i) }
  { 'href' => nil, 'src' => nil, 'data-docs-home' => nil }.each_key do |attribute|
    document.css("[#{attribute}]").each do |node|
      value = node[attribute]
      node[attribute] = base + value.sub(%r{\A(?:\./)+}, '') if relative.call(value)
    end
  end
  File.write(path, document.to_html)
end

# Publish the exact reviewed notices beside the page rendered from LICENSE.md.
after_build do
  destination = File.join(config[:build_dir], 'reference', 'licences')
  FileUtils.rm_rf(destination)
  FileUtils.mkdir_p(File.dirname(destination))
  FileUtils.cp_r(File.expand_path('../licences', root), destination)
end
