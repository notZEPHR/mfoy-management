import {formatCurrency} from "@/lib/utils";
import {Badge} from "@/components/ui/badge";
import {CheckCircle} from "lucide-react";
import {Payment} from "@/types/utils";

interface PaymentDialogProps {
    payment: Payment
}

const PaymentDialog = ({ payment }: PaymentDialogProps) => {
    return (
        <div>
            <div className="bg-muted/30 border border-border rounded-xl p-4 text-center mb-5">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5">Organization name</p>
                <p className="text-3xl font-bold text-foreground mb-2" style={{ fontFamily: "var(--font-display)" }}>
                    {formatCurrency(payment.amount)}
                </p>
                <div>
                    <Badge className="bg-emerald-500/10 text-emerald-600"><CheckCircle size={9} />Completed</Badge>
                </div>
            </div>
            <div className="divide-y divide-border mb-5">
                {[
                    { label: "Reference", value: payment.id },
                    { label: "Date", value: payment.date },
                    { label: "Guest", value: payment.guest },
                    { label: "Method", value: payment.method.replace("-", " ") },
                ].map(item => (
                    <div key={item.label} className="flex items-center justify-between py-2.5">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{item.label}</span>
                        <span className="text-sm text-foreground capitalize">{item.value}</span>
                    </div>
                ))}
            </div>
            {/*<Button className="w-full flex items-center justify-center gap-2 px-4 p-5 border border-border bg-card hover:bg-muted rounded-xl text-sm font-bold text-foreground transition-colors cursor-pointer">*/}
            {/*    <Download size={14} /> Download Receipt*/}
            {/*</Button>*/}
        </div>
    )
}
export default PaymentDialog
