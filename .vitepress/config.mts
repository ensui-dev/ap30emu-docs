// SPDX-License-Identifier: CC0-1.0
// Site configuration for the GitHub Pages build of ap30emu-docs (copied from hidizs-ap30-docs).
// The Markdown pages stay plain GitHub-flavoured Markdown: nothing here requires front matter,
// so every page reads the same on github.com and on the site.
import { defineConfig, type DefaultTheme } from 'vitepress'
import GithubSlugger from 'github-slugger'
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const repo = 'https://github.com/ensui-dev/ap30emu-docs'
// Public address of the site (GitHub Pages custom domain).
// DOCS_SITE / DOCS_BASE override it, e.g. DOCS_BASE=/ap30emu-docs/ for a build without the custom domain.
const site = (process.env.DOCS_SITE ?? 'https://ap30emu.ensui.dev').replace(/\/$/, '')
const base = process.env.DOCS_BASE ?? '/'

// Section order and page order come from the "Layout" block in README.md, so the README stays
// the single place that defines the structure.
const sections: { dir: string; title: string }[] = [
  { dir: 'guide', title: 'Guide' },
  { dir: 'emulation', title: 'Emulation' },
  { dir: 'validation', title: 'Validation' },
  { dir: 'project', title: 'Project' },
]

function layoutOrder(): Map<string, string[]> {
  const order = new Map<string, string[]>()
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  const block = readme.split('## Layout')[1]?.split('```')[1] ?? ''
  let dir = ''
  for (const line of block.split('\n')) {
    const d = line.match(/^([a-z_]+)\/\s*$/)
    if (d) { dir = d[1]; order.set(dir, []); continue }
    const f = line.match(/^\s+([A-Za-z0-9_]+\.md)\b/)
    if (f && dir) order.get(dir)!.push(f[1])
  }
  return order
}

function pageTitle(file: string): string {
  const text = readFileSync(join(root, file), 'utf8')
  const h = text.match(/^#\s+(.+)$/m)
  return h ? h[1].replace(/[`*_]/g, '').trim() : file
}

function sidebar(): DefaultTheme.SidebarItem[] {
  const order = layoutOrder()
  return sections.map(({ dir, title }) => {
    const files = (order.get(dir) ?? []).filter((f) => existsSync(join(root, dir, f)))
    const items = files
      .filter((f) => f !== 'README.md')
      .map((f) => ({ text: pageTitle(`${dir}/${f}`), link: `/${dir}/${f.replace(/\.md$/, '')}` }))
    const hasIndex = existsSync(join(root, dir, 'README.md'))
    return {
      text: title,
      link: hasIndex ? `/${dir}/` : undefined,
      collapsed: dir !== 'guide',
      items,
    }
  })
}

// Heading anchors use GitHub's rules, so "Contents" links written for github.com work here too.
const slugger = new GithubSlugger()

export default defineConfig({
  lang: 'en',
  title: 'ap30emu',
  description: 'ap30emu: an open-source emulator of the Hidizs AP30 (Rockchip RKNanoD) that runs MUNIX and the official firmware.',
  base,
  cleanUrls: true,
  sitemap: { hostname: `${site}${base}` },
  lastUpdated: true,
  srcExclude: ['LICENSES/**', '.github/**', 'node_modules/**'],
  rewrites: {
    'README.md': 'index.md',
    ':dir/README.md': ':dir/index.md',
  },
  markdown: {
    // The pages contain no intended HTML; text such as `<id>` or `<= 0x40` must stay text.
    html: false,
    // `{offset, size}` in tables and text is data, not markdown-it attribute syntax.
    attrs: { disable: true },
    // Links to files that are not pages (LICENSE, LICENSES/*.txt, .github/...) point to the file on
    // GitHub on the site, and links to README.md go to the folder index, while the Markdown keeps
    // plain relative links that also work on github.com.
    config: (md) => {
      // ```mermaid blocks: GitHub renders them natively; on the site the theme renders them in the browser
      // (.vitepress/theme/mermaid.ts). Until then, and without JavaScript, the source shows as a code block.
      const fence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const tok = tokens[idx]
        if (tok.info.trim() !== 'mermaid') return fence(tokens, idx, options, env, self)
        const src = encodeURIComponent(tok.content)
        return `<div class="mermaid-diagram" data-src="${src}" v-pre><pre class="mermaid-source"><code>${md.utils.escapeHtml(tok.content)}</code></pre></div>`
      }
      md.core.ruler.push('repo_file_links', (state) => {
        const page: string = (state.env as any).relativePath ?? ''
        for (const block of state.tokens) {
          for (const tok of block.children ?? []) {
            if (tok.type !== 'link_open') continue
            const href = tok.attrGet('href')
            if (!href || /^[a-z]+:|^#|^\//i.test(href)) continue
            const [path, hash] = href.split('#')
            const target = posix.normalize(posix.join(posix.dirname(page), path))
            if (/^(LICENSE|LICENSES\/.+|\.github\/.+)$/.test(target)) {
              tok.attrSet('href', `${repo}/blob/main/${target}${hash ? '#' + hash : ''}`)
            }
            // Plain links to full-size photos: serve the file from the repository (raw), since only
            // embedded images (![...]) are copied into the site build.
            else if (/^images\/.+\.(jpe?g|png)$/i.test(target)) {
              tok.attrSet('href', `${repo}/raw/main/${target}`)
            }
            // README.md pages are served as their folder's index (see rewrites).
            else if (/(^|\/)README\.md$/.test(path)) {
              tok.attrSet('href', path.replace(/README\.md$/, 'index.md') + (hash ? '#' + hash : ''))
            }
          }
        }
      })
    },
    anchor: {
      slugify: (s: string) => { slugger.reset(); return slugger.slug(s) },
    },
  },
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/' },
      { text: 'Emulation', link: '/emulation/' },
      { text: 'Validation', link: '/validation/' },
      { text: 'Code', link: 'https://github.com/ensui-dev/ap30emu' },
      { text: 'AP30 docs', link: 'https://ap30.ensui.dev' },
    ],
    sidebar: sidebar(),
    outline: { level: [2, 3] },
    // An arrow behind every link that leaves the site, in the text as in the menu; links between pages have none.
    externalLinkIcon: true,
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: 'https://github.com/ensui-dev/ap30emu' }],
    editLink: { pattern: `${repo}/edit/main/:path`, text: 'Edit this page on GitHub' },
    footer: {
      message: 'Text CC BY 4.0 · tables and snippets CC0 1.0 · emulator MIT · not affiliated with Hidizs',
      copyright: 'the ap30emu contributors',
    },
  },
})
