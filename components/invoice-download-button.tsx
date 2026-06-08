import {Invoice} from "@/types/utils";
import React, {useRef} from "react";
import InvoiceTemplate from "@/components/invoice-template";
import {Button} from "@/components/ui/button";
import {FileText} from "lucide-react";
import {useReactToPrint} from "react-to-print";


interface InvoiceDownloadButtonProps {
    invoice: Invoice;
    trigger?: React.ReactNode;
    onDownloaded?: () => void;
}

const InvoiceDownloadButton = ({ invoice, trigger, onDownloaded }: InvoiceDownloadButtonProps) => {
    const ref = useRef<HTMLDivElement>(null);

    const handlePrint = useReactToPrint({
        contentRef: ref,
        documentTitle: invoice.number,
        onAfterPrint: onDownloaded,
        pageStyle: `
            @page {
                size: A4;
                margin: 0;
            }
            @media print {
                body {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
            }
        `,
    });
    return (
        <>
            {/* Hidden invoice — only visible to the print engine */}
            <div className="hidden print:block">
                <InvoiceTemplate ref={ref} invoice={invoice} />
            </div>

            {trigger ? (
                <div onClick={() => handlePrint()} className="cursor-pointer">
                    {trigger}
                </div>
            ) : (
                <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Download Invoice"
                    onClick={() => handlePrint()}
                    className="dark:hover:bg-foreground/10 cursor-pointer"
                >
                    <FileText size={12} />
                </Button>
            )}
        </>
    );
}
export default InvoiceDownloadButton
