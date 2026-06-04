// components/invoice-document.tsx
"use client";

import { forwardRef } from "react";
import {formatCurrency, formatDate} from "@/lib/utils";
import {Invoice} from "@/types/utils";

const statusStyles: Record<string, string> = {
    Paid:    "bg-teal-900/80 text-teal-300",
    Unpaid:  "bg-teal-900/80 text-teal-300",
    Overdue: "bg-red-900/80 text-red-300",
};

const InvoiceTemplate = forwardRef<HTMLDivElement, { invoice: Invoice }>(
    ({ invoice }, ref) => {
        const {
            number, issueDate, dueDate, paymentTerms,
            status, business, items, taxRate, notes,
        } = invoice;

        const subtotal = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
        const tax      = subtotal * taxRate;
        const total    = subtotal + tax;

        return (
            <div ref={ref} className="bg-white text-slate-800 text-sm font-sans w-full">

                {/* Accent bar */}
                <div className="h-0.75 bg-linear-to-r from-teal-600 to-slate-900 print:block" />

                {/* Header */}
                <div className="bg-slate-900 px-8 py-6 flex justify-between items-start">
                    <div>
                        <div className="w-8 h-8 bg-teal-600 rounded-md flex items-center justify-center mb-2">
                            <span className="text-white text-sm font-bold">
                                {business.name.charAt(0).toUpperCase()}
                            </span>
                        </div>
                        <p className="text-slate-100 text-sm font-semibold mb-1">{business.name}</p>
                        <p className="text-slate-400 text-xs leading-relaxed whitespace-pre-line">
                            {business.address}{"\n"}TIN: {business.tin}{"\n"}{business.email}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-slate-100 text-2xl font-bold tracking-widest mb-1">INVOICE</p>
                        <p className="text-slate-400 text-xs mb-2">#{number}</p>
                        <span className={`text-[10px] uppercase tracking-wide px-3 py-1 rounded-full ${statusStyles[status] ?? statusStyles.Unpaid}`}>
                            {status}
                        </span>
                    </div>
                </div>

                {/* Meta bar */}
                <div className="bg-slate-50 border-b border-slate-200 px-8 py-3 grid grid-cols-3">
                    {[
                        { label: "Issue date",    value: formatDate(new Date(issueDate)) },
                        { label: "Due date",      value: formatDate(new Date(dueDate)) },
                        { label: "Payment terms", value: paymentTerms },
                    ].map(({ label, value }) => (
                        <div key={label}>
                            <p className="text-[9px] text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                            <p className="text-xs font-semibold text-slate-800">{value}</p>
                        </div>
                    ))}
                </div>

                {/* Line items */}
                <div className="px-8 pb-4">
                    <table className="w-full mt-4 border-collapse">
                        <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="text-left text-[9px] uppercase tracking-widest text-slate-400 font-medium px-3 py-2 w-[42%]">Description</th>
                            <th className="text-right text-[9px] uppercase tracking-widest text-slate-400 font-medium px-3 py-2 w-[14%]">Qty</th>
                            <th className="text-right text-[9px] uppercase tracking-widest text-slate-400 font-medium px-3 py-2 w-[22%]">Unit price</th>
                            <th className="text-right text-[9px] uppercase tracking-widest text-slate-400 font-medium px-3 py-2 w-[22%]">Amount</th>
                        </tr>
                        </thead>
                        <tbody>
                        {items.map((item, i) => (
                            <tr key={i} className="border-b border-slate-100">
                                <td className="px-3 py-2.5 align-top">
                                    <p className="text-slate-800">{item.name}</p>
                                    {item.sku && (
                                        <p className="text-[10px] text-slate-400 mt-0.5">SKU: {item.sku}</p>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-right text-slate-500 tabular-nums">{item.qty}</td>
                                <td className="px-3 py-2.5 text-right text-slate-500 tabular-nums">{formatCurrency(item.unitPrice)}</td>
                                <td className="px-3 py-2.5 text-right font-semibold text-slate-800 tabular-nums">{formatCurrency(item.qty * item.unitPrice)}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals */}
                <div className="px-8 pt-3 border-t border-slate-200 flex justify-end">
                    <div className="w-48 space-y-1.5">
                        <div className="flex justify-between text-xs text-slate-500">
                            <span>Subtotal</span>
                            <span className="tabular-nums">{formatCurrency(subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                            <span>VAT ({taxRate * 100}%)</span>
                            <span className="tabular-nums">{formatCurrency(tax)}</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-900 pt-2 mt-1">
                            <span>Total due</span>
                            <span className="tabular-nums">{formatCurrency(total)}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="bg-slate-50 border-t border-slate-200 px-8 py-4 mt-6 flex justify-between gap-6">
                    <div>
                        <p className="text-[9px] text-slate-400 uppercase tracking-widest mb-1">Payment instructions</p>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            {business.bankName} · A/C {business.bankAccount}<br />
                            Ref: {number}
                        </p>
                    </div>
                    {notes && (
                        <div>
                            <p className="text-[9px] text-slate-400 uppercase tracking-widest mb-1">Notes</p>
                            <p className="text-xs text-slate-500 leading-relaxed">{notes}</p>
                        </div>
                    )}
                    <div className="text-right">
                        <p className="text-[9px] text-slate-400 uppercase tracking-widest mb-1">Queries</p>
                        <p className="text-xs text-slate-500">{business.email}</p>
                    </div>
                </div>

            </div>
        );
    }
);

InvoiceTemplate.displayName = "InvoiceTemplate";

export default InvoiceTemplate;