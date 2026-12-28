import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Download, Printer } from 'lucide-react'
import { InvoiceDocument } from './InvoiceDocument'
import { invoiceFileTitle } from './format'
import type { Invoice } from './types'
import './invoice.css'

/** 210 mm at 96 px per inch */
const A4_WIDTH_PX = 794

interface InvoiceScreenProps {
  invoice: Invoice | undefined
  isLoading: boolean
  /** message to show instead of the invoice */
  error?: string | null
  back: { to: string; label: string }
}

/**
 * The invoice page used by the customer site and the admin panel: a toolbar (back, print,
 * download as PDF) over the A4 document, scaled down to fit on phones. "Download PDF" opens
 * the browser's print dialog with the file named after the invoice; choose "Save as PDF".
 */
export function InvoiceScreen({ invoice, isLoading, error, back }: InvoiceScreenProps) {
  const fitRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)

  // scale the A4 page down to the screen width (print always uses the real size)
  useLayoutEffect(() => {
    const el = fitRef.current
    if (!el) return
    const update = () => setZoom(Math.min(1, el.clientWidth / A4_WIDTH_PX))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [invoice])

  // the browser suggests the page title as the PDF's file name
  useEffect(() => {
    if (!invoice) return
    const previous = document.title
    document.title = invoiceFileTitle(invoice.number, invoice.bookingNumber, invoice.revision)
    return () => { document.title = previous }
  }, [invoice])

  if (isLoading) {
    return (
      <div className="inv-screen">
        <div className="inv-message"><p>Loading your invoice…</p></div>
      </div>
    )
  }

  if (error || !invoice) {
    return (
      <div className="inv-screen">
        <div className="inv-message" role="alert">
          <h1>Invoice not available</h1>
          <p>{error || 'We could not find this invoice.'}</p>
          <Link className="inv-btn" to={back.to}><ArrowLeft aria-hidden="true" /> {back.label}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="inv-screen">
      {/* A4 without browser margins, only while the invoice is open */}
      <style>{'@page { size: A4; margin: 0; }'}</style>
      <div className="inv-toolbar">
        <Link className="inv-btn" to={back.to}><ArrowLeft aria-hidden="true" /> {back.label}</Link>
        <div className="inv-toolbar-actions">
          <button type="button" className="inv-btn" onClick={() => window.print()}><Printer aria-hidden="true" /> Print</button>
          <button type="button" className="inv-btn inv-btn-primary" onClick={() => window.print()}><Download aria-hidden="true" /> Download PDF</button>
        </div>
      </div>
      <div className="inv-fit" ref={fitRef}>
        <div style={{ zoom }} className="inv-zoom">
          <InvoiceDocument invoice={invoice} />
        </div>
      </div>
    </div>
  )
}
