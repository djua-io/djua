const spreadsheetCell = (value: string) => /^[=+@\-\t\r]/.test(value) ? `'${value}` : value
export const buildCsv = (columns: string[], rows: string[][]) => `\ufeff${[columns, ...rows].map(row => row.map(value => `"${spreadsheetCell(value).replace(/"/g, '""')}"`).join(',')).join('\r\n')}`
export function buildExcelXml(columns: string[], rows: string[][]) {
  const xml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="header"><Font ss:Bold="1"/><Interior ss:Color="#FFF0E6" ss:Pattern="Solid"/></Style></Styles><Worksheet ss:Name="Rapport"><Table>${[columns, ...rows].map((row, index) => `<Row>${row.map(value => `<Cell${index ? '' : ' ss:StyleID="header"'}><Data ss:Type="String">${xml(value)}</Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet></Workbook>`
}

/** Small dependency-free, paginated table export. ASCII text keeps PDF byte offsets deterministic. */
export function buildTablePdf(title: string, columns: string[], rows: string[][]) {
  const clean = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/≤/g, '<=').replace(/[^\x20-\x7e]/g, ' ')
  const escape = (value: string) => value.replace(/[\\()]/g, '\\$&')
  const wrap = (value: string, limit: number) => {
    const result: string[] = []; let remaining = clean(value)
    while (remaining.length > limit) { const space = remaining.lastIndexOf(' ', limit); const cut = space > limit / 2 ? space : limit; result.push(remaining.slice(0, cut)); remaining = remaining.slice(cut).trimStart() }
    return [...result, remaining]
  }
  const width = columns.length > 4 ? 842 : 595, height = columns.length > 4 ? 595 : 842
  const margin = 32, cellWidth = (width - margin * 2) / Math.max(1, columns.length), maxChars = Math.max(5, Math.floor((cellWidth - 12) / 4.8))
  const titleLines = wrap(title, Math.floor((width - margin * 2) / 8))
  const headers = columns.map(value => wrap(value, maxChars)), headerHeight = Math.max(1, ...headers.map(lines => lines.length)) * 12 + 14
  const streams: string[] = []; let commands: string[] = []; let y = 0
  const text = (value: string, x: number, baseline: number, size = 8) => commands.push(`BT /F1 ${size} Tf 1 0 0 1 ${x} ${baseline} Tm (${escape(value)}) Tj ET`)
  const newPage = () => {
    if (commands.length) streams.push(commands.join('\n'))
    commands = ['0.08 0.14 0.23 rg']
    titleLines.forEach((line, index) => text(line, margin, height - margin - 12 - index * 17, 13))
    y = height - margin - titleLines.length * 17 - 16
    commands.push(`1 0.94 0.9 rg ${margin} ${y - headerHeight} ${width - margin * 2} ${headerHeight} re f`, '0.08 0.14 0.23 rg')
    headers.forEach((lines, column) => lines.forEach((line, index) => text(line, margin + column * cellWidth + 6, y - 15 - index * 12)))
    y -= headerHeight
  }
  newPage()
  for (const row of rows) {
    const cells = columns.map((_, index) => wrap(row[index] || '', maxChars)), lineCount = Math.max(1, ...cells.map(lines => lines.length))
    let line = 0
    while (line < lineCount) {
      if (y < margin + 42) newPage()
      const capacity = Math.max(1, Math.floor((y - margin - 28) / 12)), take = Math.min(capacity, lineCount - line)
      cells.forEach((lines, column) => lines.slice(line, line + take).forEach((value, index) => text(value, margin + column * cellWidth + 6, y - 15 - index * 12)))
      y -= take * 12 + 13
      commands.push(`0.9 0.91 0.93 RG ${margin} ${y} m ${width - margin} ${y} l S`)
      line += take
      if (line < lineCount) newPage()
    }
  }
  streams.push(commands.join('\n'))
  const objects: string[] = ['', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  const pageIds: number[] = []
  streams.forEach((stream, index) => {
    const pageId = objects.length + 1, streamId = pageId + 1; pageIds.push(pageId)
    const footer = `\nBT /F1 8 Tf 1 0 0 1 ${margin} 18 Tm (Djua - ${index + 1} / ${streams.length}) Tj ET`
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${streamId} 0 R >>`, `<< /Length ${stream.length + footer.length} >>\nstream\n${stream}${footer}\nendstream`)
  })
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>'; objects[1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${streams.length} >>`
  let pdf = '%PDF-1.4\n'; const offsets = [0]
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n` })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return pdf
}
