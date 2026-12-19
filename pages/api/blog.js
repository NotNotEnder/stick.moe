// pages/api/blog.js — lists blog posts from public/blog/*.txt, newest first.
// Each post is a plain text file with a small header (see
// public/blog/_templates/TEMPLATE.txt). Files starting with "_" and
// anything inside public/blog/_templates are ignored, so unfinished
// templates can sit there without showing up on the site.
import fs from 'fs'
import path from 'path'

// accepts "2026-08-26" or "8/26/26" (same style as the SOTW archive)
export function parsePostDate(raw) {
  if (!raw) return 0
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw.trim())
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])).getTime()
  const slash = /^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/.exec(raw.trim())
  if (slash) {
    const year = Number(slash[3])
    return new Date(year < 100 ? 2000 + year : year, Number(slash[1]) - 1, Number(slash[2])).getTime()
  }
  const loose = Date.parse(raw)
  return Number.isNaN(loose) ? 0 : loose
}

function header(text, field) {
  return (new RegExp(`^${field}:\\s*(.+)$`, 'm').exec(text) || [])[1]?.trim() || ''
}

export default function handler(req, res) {
  const dir = path.join(process.cwd(), 'public', 'blog')
  let posts = []
  try {
    posts = fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.txt') && !e.name.startsWith('_'))
      .map((e) => {
        const slug = e.name.replace(/\.txt$/, '')
        // only the header block is needed here — the body is fetched
        // straight from /blog/<slug>.txt when a post window opens
        const text = fs.readFileSync(path.join(dir, e.name), 'utf8').slice(0, 2000)
        const date = header(text, 'DATE')
        return {
          slug,
          title: header(text, 'TITLE') || slug,
          date,
          time: parsePostDate(date),
        }
      })
      .sort((a, b) => b.time - a.time)
  } catch {
    posts = []
  }
  res.status(200).json({ posts })
}
