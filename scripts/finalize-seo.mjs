import { readFile, writeFile } from 'node:fs/promises'

const canonical = 'https://nacodev.com/'

function isCanonicalOrigin(value) {
  try {
    return new URL(value).origin === new URL(canonical).origin
  } catch {
    return false
  }
}

const primaryDomainIsCanonical = isCanonicalOrigin(process.env.URL)
const productionContext = process.env.CONTEXT === 'production'
const isProduction = productionContext
  && process.env.NETLIFY === 'true'
  && process.env.BRANCH === 'main'
  && primaryDomainIsCanonical

if (productionContext && primaryDomainIsCanonical && !isProduction) {
  throw new Error('Production SEO: expected Netlify main with nacodev.com as the primary URL.')
}

const indexPath = 'dist/index.html'
const html = await readFile(indexPath, 'utf8')
const previewRobotsTag = '<meta name="robots" content="noindex, follow" />'
if (!html.includes(previewRobotsTag)) {
  throw new Error('Missing default noindex tag in the freshly built index.html.')
}

// Keep crawling open in both environments so crawlers can see the HTML and HTTP directives.
const robots = 'User-agent: *\nDisallow:\n'
if (isProduction) {
  await writeFile(indexPath, html.replace(previewRobotsTag, `<meta name="robots" content="index, follow" />\n    <link rel="canonical" href="${canonical}" />`))
  await writeFile('dist/robots.txt', `${robots}\nSitemap: ${canonical}sitemap.xml\n`)
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${canonical}</loc></url>\n</urlset>\n`)
} else {
  await writeFile('dist/robots.txt', robots)
  await writeFile('dist/_headers', '/*\n  X-Robots-Tag: noindex, follow\n')
}

console.log(isProduction ? 'SEO: indexable production build' : 'SEO: noindex preview build')
