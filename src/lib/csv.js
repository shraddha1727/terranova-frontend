/** Build a CSV string from rows + column definitions and trigger a client-side download. */
export function downloadCsv(filename, rows, columns) {
  const escape = (v) => {
    if (v === null || v === undefined) return ''
    const s = String(v)
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const header = columns.map((c) => escape(c.label)).join(',')
  const body = rows.map((r) =>
    columns.map((c) => escape(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','),
  )
  // Prefix a UTF-8 BOM so Excel renders ₹ and other characters correctly.
  const csv = String.fromCharCode(0xfeff) + [header, ...body].join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
