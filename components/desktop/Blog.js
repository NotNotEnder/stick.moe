// components/desktop/Blog.js — blog list + per-post reader.
// The list is self-updating: it reads /public/blog on the server (see
// pages/api/blog.js), so dropping a new public/blog/<slug>.txt file in
// is enough. Post files look like:
//
//   TITLE: My Post
//   DATE: 2026-08-26
//   ---
//   body goes here
//
// Body formatting: blank line = new paragraph, "## Text" = heading,
// "- item" = bullet, **bold**, *italic*, [text](https://link).
import { useEffect, useState } from 'react'
import styles from '../../styles/desktop.module.css'

// Window titles for open post windows. Desktop.js builds a window from
// just an id ("post:<slug>"), so the title is stashed here on click and
// falls back to the slug if it is somehow missing.
const POST_TITLES = new Map()
export const registerPostTitle = (slug, title) => POST_TITLES.set(slug, title)
export const getPostTitle = (slug) => POST_TITLES.get(slug) || slug

// "2026-08-26" / "8/26/26" -> "8/26/26"
export function formatPostDate(raw) {
  if (!raw) return ''
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw.trim())
  if (!iso) return raw.trim()
  return `${Number(iso[2])}/${Number(iso[3])}/${iso[1].slice(2)}`
}

export function BlogListContent({ onOpenPost }) {
  const [posts, setPosts] = useState(null) // null = loading
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/api/blog')
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return
        const list = data.posts || []
        list.forEach((p) => registerPostTitle(p.slug, p.title))
        setPosts(list)
      })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [])

  return (
    <div>
      <h1 className={styles.h}>★ BLOG ★</h1>
      {error && <div className={styles.sotwHint}>couldn&apos;t load posts</div>}
      {posts && posts.length === 0 && <div className={styles.sotwHint}>no posts yet — check back soon!</div>}
      <div className={styles.blogList}>
        {posts && posts.map((post) => (
          <a
            key={post.slug}
            className={styles.blogItem}
            onClick={() => onOpenPost(post.slug, post.title)}
            title={`Read ${post.title}`}
          >
            <span className={styles.blogItemTitle}>📝 {post.title}</span>
            <span className={styles.blogItemDate}>{formatPostDate(post.date)}</span>
          </a>
        ))}
      </div>
    </div>
  )
}

// **bold**, *italic*, [text](url) — everything else stays literal text
function inline(text, keyPrefix) {
  const out = []
  const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g
  let last = 0
  let match
  let i = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index))
    const key = `${keyPrefix}-${i++}`
    if (match[1]) out.push(<b key={key}>{match[1]}</b>)
    else if (match[2]) out.push(<i key={key}>{match[2]}</i>)
    else out.push(
      <a key={key} className={styles.blogLink} href={match[4]} target="_blank" rel="noopener noreferrer">
        {match[3]}
      </a>
    )
    last = pattern.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function renderBody(body) {
  const blocks = body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  return blocks.map((block, i) => {
    if (block.startsWith('## ')) {
      return <h2 key={i} className={styles.h2}>{inline(block.slice(3).trim(), i)}</h2>
    }
    const lines = block.split('\n')
    if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
      return (
        <ul key={i} className={styles.interests}>
          {lines.map((l, j) => <li key={j}>{inline(l.trim().replace(/^[-*]\s+/, ''), `${i}-${j}`)}</li>)}
        </ul>
      )
    }
    return (
      <p key={i} className={styles.p}>
        {lines.map((l, j) => (
          <span key={j}>{inline(l, `${i}-${j}`)}{j < lines.length - 1 && <br />}</span>
        ))}
      </p>
    )
  })
}

export function BlogPostContent({ slug }) {
  const [post, setPost] = useState(null) // null = loading
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch(`/blog/${slug}.txt`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('missing'))))
      .then((text) => {
        if (cancelled) return
        const title = (/^TITLE:\s*(.+)$/m.exec(text) || [])[1]?.trim() || getPostTitle(slug)
        const date = (/^DATE:\s*(.+)$/m.exec(text) || [])[1]?.trim() || ''
        // body = everything after the header (a "---" line, or the last header line)
        const split = text.split(/^---+\s*$/m)
        const body = split.length > 1
          ? split.slice(1).join('\n---\n')
          : text.replace(/^(?:TITLE|DATE):.*$/gm, '')
        setPost({ title, date, body: body.replace(/^\s+/, '') })
      })
      .catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true }
  }, [slug])

  if (error) return <div className={styles.sotwHint}>couldn&apos;t load this post</div>
  if (!post) return <div className={styles.sotwHint}>loading…</div>

  return (
    <div>
      <h1 className={styles.h}>{post.title}</h1>
      {post.date && <div className={styles.blogPostDate}>posted {formatPostDate(post.date)}</div>}
      <div className={styles.blogBody}>{renderBody(post.body)}</div>
    </div>
  )
}
