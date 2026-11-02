import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, FileDown, FileSpreadsheet, FileText } from 'lucide-react'

import { buildCsv, buildExcelXml, buildTablePdf } from '../../lib/tabular-export'

type ExportFormat = 'pdf' | 'excel' | 'csv'

export type ExportMenuProps = {
  title: string
  fileName: string
  columns: string[]
  rows: string[][]
}


function downloadFile(filename: string, content: string, type: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 0)
}

export function ExportMenu({ title, fileName, columns, rows }: ExportMenuProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const exportRows = (format: ExportFormat) => {
    if (format === 'pdf') downloadFile(`${fileName}.pdf`, buildTablePdf(title, columns, rows), 'application/pdf')
    else if (format === 'excel') downloadFile(`${fileName}.xls`, buildExcelXml(columns, rows), 'application/vnd.ms-excel;charset=utf-8')
    else downloadFile(`${fileName}.csv`, buildCsv(columns, rows), 'text/csv;charset=utf-8')
    setOpen(false)
  }

  return <div className="exportMenu" ref={menuRef}><button type="button" className="workspaceAction" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}><Download size={16}/>Exporter<ChevronDown size={15}/></button>{open && <div className="exportMenuList" role="menu"><button type="button" role="menuitem" onClick={() => exportRows('pdf')}><FileText size={16}/>PDF</button><button type="button" role="menuitem" onClick={() => exportRows('excel')}><FileSpreadsheet size={16}/>Excel</button><button type="button" role="menuitem" onClick={() => exportRows('csv')}><FileDown size={16}/>CSV</button></div>}</div>
}
