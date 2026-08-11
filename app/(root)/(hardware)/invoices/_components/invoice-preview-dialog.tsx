'use client'

import {useRef} from "react"
import {useReactToPrint} from "react-to-print"
import {useQuery} from "@tanstack/react-query"
import {Download} from "lucide-react"
import {Dialog, DialogContent, DialogHeader, DialogTitle} from "@/components/ui/dialog"
import {Button} from "@/components/ui/button"
import {Skeleton} from "@/components/ui/skeleton"
import InvoiceTemplate from "@/components/invoice-template"
import {getInvoiceAction} from "@/lib/actions/hardware/invoices/queries"

interface Props {
    invoiceId: string | null
    open: boolean
    onOpenChange: (open: boolean) => void
}

const InvoicePreviewDialog = ({invoiceId, open, onOpenChange}: Props) => {
    const ref = useRef<HTMLDivElement>(null)

    const {data: doc, isLoading} = useQuery({
        queryKey: ["invoice", invoiceId],
        queryFn: () => getInvoiceAction(invoiceId!),
        enabled: open && !!invoiceId,
    })

    const print = useReactToPrint({
        contentRef: ref,
        documentTitle: doc?.invoiceNumber ?? "invoice",
        // margin: 0 drops the browser's own date/URL/page-number header & footer and
        // lets the navy band bleed to the edge; print-color-adjust keeps the fills.
        pageStyle: `
            @page { size: A4; margin: 0; }
            @media print {
                * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            }
        `,
    })

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="styled-shape rounded-lg sm:max-w-2xl">
                <DialogHeader className="flex flex-row items-center justify-between gap-3">
                    <DialogTitle>{doc ? `Invoice ${doc.invoiceNumber}` : "Invoice"}</DialogTitle>
                    <Button
                        onClick={() => print()}
                        disabled={!doc}
                        className="flex items-center gap-2 mr-8 bg-[#214079] hover:bg-[#1A3260] text-white styled-shape rounded-lg px-3.5 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
                    >
                        <Download size={14} /> Download
                    </Button>
                </DialogHeader>

                <div className="max-h-[70vh] overflow-y-auto">
                    {isLoading || !doc ? (
                        <div className="space-y-3">
                            <Skeleton className="h-24 w-full styled-shape rounded-lg" />
                            <Skeleton className="h-40 w-full styled-shape rounded-lg" />
                            <Skeleton className="h-20 w-full styled-shape rounded-lg" />
                        </div>
                    ) : (
                        <div className="border border-border styled-shape rounded-lg overflow-hidden">
                            <InvoiceTemplate ref={ref} document={doc} />
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default InvoicePreviewDialog
