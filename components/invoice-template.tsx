"use client";

import {forwardRef} from "react";
import {formatCurrency, formatDate, formatTin} from "@/lib/utils";
import type {InvoiceDocument, InvoiceStatus} from "@/lib/invoice";

const statusStyles: Record<InvoiceStatus, {bg: string; text: string; label: string}> = {
    completed: {bg: "#D1FAE5", text: "#065F46", label: "Paid"},
    pending: {bg: "#FEF3C7", text: "#92400E", label: "Pending"},
    overdue: {bg: "#FEE2E2", text: "#991B1B", label: "Overdue"},
};

const InvoiceTemplate = forwardRef<HTMLDivElement, {document: InvoiceDocument}>(
    ({document: inv}, ref) => {
        const status = statusStyles[inv.status];

        return (
            <div ref={ref} style={{background: "#ffffff", color: "#334155", fontFamily: "system-ui, sans-serif", fontSize: 13, width: "100%", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact"}}>
                <div style={{height: 5, background: "#214079"}} />

                {/* Header */}
                <div style={{background: "#214079", padding: "22px 28px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16}}>
                    <div>
                        <div style={{display: "flex", alignItems: "center", gap: 10, marginBottom: 10}}>
                            <div style={{width: 34, height: 34, background: "#fff", borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center"}}>
                                <span style={{color: "#214079", fontWeight: 600, fontSize: 16}}>{inv.business.name.charAt(0).toUpperCase()}</span>
                            </div>
                            <span style={{color: "#fff", fontSize: 15, fontWeight: 600}}>{inv.business.name}</span>
                        </div>
                        <p style={{margin: 0, color: "#c7d2e4", fontSize: 11.5, lineHeight: 1.6, whiteSpace: "pre-line"}}>
                            {[inv.business.address, inv.business.tin ? `TIN: ${formatTin(inv.business.tin)}` : null, inv.business.email].filter(Boolean).join("\n")}
                        </p>
                    </div>
                    <div style={{textAlign: "right"}}>
                        <p style={{margin: "0 0 4px", color: "#fff", fontSize: 22, fontWeight: 600, letterSpacing: 3}}>INVOICE</p>
                        <p style={{margin: "0 0 10px", color: "#c7d2e4", fontSize: 12, fontFamily: "monospace"}}>{inv.invoiceNumber}</p>
                        <span style={{display: "inline-block", background: status.bg, color: status.text, fontSize: 10.5, padding: "4px 12px", borderRadius: 20, letterSpacing: 0.5}}>{status.label}</span>
                    </div>
                </div>

                {/* Bill-to + dates */}
                <div style={{display: "flex", justifyContent: "space-between", gap: 24, padding: "22px 28px 4px"}}>
                    <div>
                        <p style={{margin: "0 0 6px", fontSize: 9.5, letterSpacing: 1.5, color: "#94a3b8", textTransform: "uppercase"}}>Bill to</p>
                        <p style={{margin: "0 0 3px", fontSize: 14, fontWeight: 600, color: "#0f172a"}}>{inv.customer.name}</p>
                        <p style={{margin: 0, fontSize: 12, color: "#64748b", lineHeight: 1.7, whiteSpace: "pre-line"}}>
                            {[inv.customer.phone, inv.customer.tin ? `TIN: ${formatTin(inv.customer.tin)}` : null].filter(Boolean).join("\n")}
                        </p>
                    </div>
                    <div style={{display: "flex", gap: 28, textAlign: "right"}}>
                        <div>
                            <p style={{margin: "0 0 6px", fontSize: 9.5, letterSpacing: 1.5, color: "#94a3b8", textTransform: "uppercase"}}>Issued</p>
                            <p style={{margin: 0, fontSize: 12.5, fontWeight: 600, color: "#0f172a"}}>{formatDate(new Date(inv.issueDate))}</p>
                        </div>
                        {inv.status !== "completed" && (
                            <div>
                                <p style={{margin: "0 0 6px", fontSize: 9.5, letterSpacing: 1.5, color: "#94a3b8", textTransform: "uppercase"}}>Due</p>
                                <p style={{margin: 0, fontSize: 12.5, fontWeight: 600, color: "#0f172a"}}>{formatDate(new Date(inv.dueDate))}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Line items */}
                <div style={{padding: "16px 28px 0"}}>
                    <table style={{width: "100%", borderCollapse: "collapse", fontSize: 12.5}}>
                        <thead>
                            <tr style={{borderBottom: "1.5px solid #214079"}}>
                                <th style={{textAlign: "left", padding: "8px 6px", fontSize: 9.5, letterSpacing: 1, color: "#94a3b8", fontWeight: 500, textTransform: "uppercase"}}>Item</th>
                                <th style={{textAlign: "right", padding: "8px 6px", fontSize: 9.5, letterSpacing: 1, color: "#94a3b8", fontWeight: 500, textTransform: "uppercase"}}>Qty</th>
                                <th style={{textAlign: "right", padding: "8px 6px", fontSize: 9.5, letterSpacing: 1, color: "#94a3b8", fontWeight: 500, textTransform: "uppercase"}}>Unit price</th>
                                <th style={{textAlign: "right", padding: "8px 6px", fontSize: 9.5, letterSpacing: 1, color: "#94a3b8", fontWeight: 500, textTransform: "uppercase"}}>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {inv.items.map((item, i) => (
                                <tr key={i} style={{borderBottom: "0.5px solid #eef2f6"}}>
                                    <td style={{padding: "12px 6px", color: "#0f172a"}}>{item.name}</td>
                                    <td style={{padding: "12px 6px", textAlign: "right", color: "#64748b"}}>{item.quantity}</td>
                                    <td style={{padding: "12px 6px", textAlign: "right", color: "#64748b"}}>{formatCurrency(item.unitPrice)}</td>
                                    <td style={{padding: "12px 6px", textAlign: "right", fontWeight: 600, color: "#0f172a"}}>{formatCurrency(item.total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals */}
                <div style={{display: "flex", justifyContent: "flex-end", padding: "4px 28px 0"}}>
                    <div style={{width: 240}}>
                        <div style={{display: "flex", justifyContent: "space-between", padding: "7px 0", fontSize: 12.5, color: "#64748b"}}>
                            <span>Subtotal</span><span>{formatCurrency(inv.subtotal)}</span>
                        </div>
                        <div style={{display: "flex", justifyContent: "space-between", padding: "7px 0", fontSize: 12.5, color: "#64748b", borderBottom: "0.5px solid #e2e8f0"}}>
                            <span>VAT ({inv.taxRate}%)</span><span>{formatCurrency(inv.taxAmount)}</span>
                        </div>
                        <div style={{display: "flex", justifyContent: "space-between", padding: "10px 0 0", fontSize: 15, fontWeight: 700, color: "#214079"}}>
                            <span>Total due</span><span>{formatCurrency(inv.totalAmount)}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{marginTop: 22, padding: "18px 28px", background: "#f8fafc", borderTop: "0.5px solid #e2e8f0", display: "flex", justifyContent: "space-between", gap: 28}}>
                    {inv.paymentAccounts.length > 0 && (
                        <div style={{flex: 1}}>
                            <p style={{margin: "0 0 8px", fontSize: 9.5, letterSpacing: 1.5, color: "#94a3b8", textTransform: "uppercase"}}>Pay to any of</p>
                            <div style={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 20px"}}>
                                {inv.paymentAccounts.map((acc, i) => (
                                    <div key={i}>
                                        <p style={{margin: 0, fontSize: 11.5, color: "#0f172a", fontWeight: 600}}>{acc.label}</p>
                                        <p style={{margin: 0, fontSize: 11, color: "#64748b"}}>{acc.number}{acc.accountName ? ` · ${acc.accountName}` : ""}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {inv.notes && (
                        <div style={{maxWidth: 220}}>
                            <p style={{margin: "0 0 8px", fontSize: 9.5, letterSpacing: 1.5, color: "#94a3b8", textTransform: "uppercase"}}>Notes</p>
                            <p style={{margin: 0, fontSize: 11.5, color: "#64748b", lineHeight: 1.7}}>{inv.notes}</p>
                        </div>
                    )}
                </div>
            </div>
        );
    }
);

InvoiceTemplate.displayName = "InvoiceTemplate";

export default InvoiceTemplate;
