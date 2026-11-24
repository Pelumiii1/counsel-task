import React from 'react'

export interface RichTextContentProps {
  content?: string | null
  className?: string
  fallback?: React.ReactNode
}

const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'UL',
  'OL',
  'LI',
  'A',
  'SPAN',
  'DIV',
  'BLOCKQUOTE',
])

const SAFE_URL_PATTERN = /^(https?:\/\/|mailto:|tel:)/i

/**
 * Converts an HTML string into clean plain text (useful for single-line snippets and previews).
 */
export function stripHtmlTags(input?: string | null): string {
  if (!input) return ''
  if (!/<\/?[a-z][\s\S]*>/i.test(input)) return input
  return input
    .replace(/<\/(p|div|li|br)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

function sanitizeHtml(dirty: string): string {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    // SSR fallback: strip script/style/iframe/object/svg tags and on* event attributes
    return dirty
      .replace(/<(script|style|iframe|object|embed|svg|form|input|button|meta|link)[\s\S]*?>[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|style|iframe|object|embed|svg|form|input|button|meta|link)[^>]*\/?>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/href\s*=\s*(?:"javascript:[^"]*"|'javascript:[^']*'|javascript:[^\s>]+)/gi, 'href="#"')
  }

  const parser = new DOMParser()
  const doc = parser.parseFromString(dirty, 'text/html')

  function cleanNode(node: Node) {
    const children = Array.from(node.childNodes)
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element
        const tagName = el.tagName.toUpperCase()

        if (!ALLOWED_TAGS.has(tagName)) {
          // For dangerous container tags (script, style, iframe, svg, object), drop completely
          if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'FORM'].includes(tagName)) {
            el.remove()
            continue
          }
          // Otherwise unwrap into text/safe children
          cleanNode(el)
          const fragment = doc.createDocumentFragment()
          while (el.firstChild) {
            fragment.appendChild(el.firstChild)
          }
          el.replaceWith(fragment)
          continue
        }

        // Strip all attributes except safe href on <a>
        const attrs = Array.from(el.attributes)
        for (const attr of attrs) {
          const attrName = attr.name.toLowerCase()
          if (tagName === 'A' && attrName === 'href') {
            const hrefVal = attr.value.trim()
            if (!SAFE_URL_PATTERN.test(hrefVal)) {
              el.removeAttribute('href')
            }
          } else {
            el.removeAttribute(attr.name)
          }
        }

        if (tagName === 'A' && el.hasAttribute('href')) {
          el.setAttribute('target', '_blank')
          el.setAttribute('rel', 'noopener noreferrer')
        }

        cleanNode(el)
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove()
      }
    }
  }

  cleanNode(doc.body)
  return doc.body.innerHTML
}

/**
 * Renders rich text safely, supporting both HTML produced by RichTextEditor
 * and legacy plain text with double newlines / spacing.
 */
export function RichTextContent({
  content,
  className = '',
  fallback = null,
}: RichTextContentProps) {
  if (!content || !content.trim()) {
    return <>{fallback}</>
  }

  // Check if string contains HTML tags
  const isHTML = /<\/?[a-z][\s\S]*>/i.test(content)

  if (isHTML) {
    const sanitized = sanitizeHtml(content)
    return (
      <div
        className={`rich-text-rendered prose max-w-none text-inherit prose-p:my-2 prose-p:min-h-5 prose-p:leading-relaxed prose-strong:font-semibold prose-strong:text-inherit prose-em:italic prose-ul:my-2 prose-ul:list-disc prose-ul:pl-5 prose-ol:my-2 prose-ol:list-decimal prose-ol:pl-5 prose-li:my-0.5 prose-a:text-[#00726D] prose-a:underline hover:prose-a:text-[#005c58] ${className}`}
        dangerouslySetInnerHTML={{ __html: sanitized }}
      />
    )
  }

  // Plain text: preserve whitespace, newlines, and double enters
  return (
    <div className={`whitespace-pre-wrap leading-relaxed ${className}`}>
      {content}
    </div>
  )
}
