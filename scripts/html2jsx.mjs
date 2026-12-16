// One-off: converts the design reference markup to JSX. Run: node scripts/html2jsx.mjs <in.html> <out.tsx> <Name>
import fs from 'node:fs'
const [, , inp, out, name] = process.argv
let h = fs.readFileSync(inp, 'utf8')
h = h.slice(h.indexOf('</helmet>') + 9, h.indexOf('</x-dc>')).trim()
const routes = { 'Main.dc.html': '/', 'Profile.dc.html': '/profile', 'Camera.dc.html': '/camera', 'Send.dc.html': '/send', 'Friends.dc.html': '/friends', 'Settings.dc.html': '/settings' }
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const style = (s) => '@@O' + s.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
  const i = d.indexOf(':'); const k = camel(d.slice(0, i).trim()); let v = d.slice(i + 1).trim()
  return `${k}: ${/^\{\{.*\}\}$/.test(v) ? v.slice(2, -2) : JSON.stringify(v)}`
}).join(', ') + '@@C'
h = h.replace(/<a ([^>]*?)href="([^"]+)"/g, (m, a, href) => `<Link ${a}to="${routes[href] ?? '/'}"`).replace(/<\/a>/g, '</Link>')
h = h.replace(/<sc-for list="\{\{(\w+)\}\}" as="(\w+)"[^>]*>/g, (m, l, a) => `{${l}.map((${a}, i) => (<Fragment key={i}>`).replace(/<\/sc-for>/g, '</Fragment>))}')
h = h.replace(/<dc-import[^>]*><\/dc-import>/g, '')
h = h.replace(/<(\w+)((?:\s+[^<>]*?)?)(\/?)>/g, (m, tag, attrs, self) => {
  if (tag === 'Link') attrs = attrs
  attrs = attrs.replace(/\s([\w:-]+)="([^"]*)"/g, (mm, k, v) => {
    if (k === 'class') return ` className="${v}"`
    if (k === 'for') return ` htmlFor="${v}"`
    if (k === 'style') return ' style=' + style(v)
    if (k === 'sc-camel-view-box') return ` viewBox="${v}"`
    if (k === 'sc-camel-preserve-aspect-ratio') return ` preserveAspectRatio="${v}"`
    if (k.startsWith('sc-camel-on-')) return ` onClick={${v.slice(2, -2)}}`
    if (k === 'tabindex') return ` tabIndex="${v}"`
    if (/^\{\{.*\}\}$/.test(v)) return ` ${k}={${v.slice(2, -2)}}`
    if (/^(aria|data)-/.test(k) || k === 'to') return mm
    if (/^\{\{.*\}\}$/.test(v)) return ` ${camel(k)}={${v.slice(2, -2)}}`
    return ` ${camel(k)}="${v}"`
  })
  attrs = attrs.replace(/\schecked=""/, ' defaultChecked')
  if (/^(input|br|img|hr)$/.test(tag)) self = '/'
  return `<${tag}${attrs}${self ? ' /' : ''}>`
})
h = h.replace(/\{\{([^}]+)\}\}/g, '{$1}').replace(/@@O/g, '{{').replace(/@@C/g, '}}')
fs.writeFileSync(out, `import { Fragment } from 'react'\nimport { Link } from 'react-router-dom'\n\nexport default function ${name}() {\n  return (\n${h}\n  )\n}\n`)
