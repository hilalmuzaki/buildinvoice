import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { Head, Link, router, usePage } from '@inertiajs/react';

const STATUS_STYLES = {
    draft:   'bg-gray-100 text-gray-600 border-gray-300',
    sent:    'bg-blue-50 text-blue-700 border-blue-300',
    paid:    'bg-green-50 text-green-700 border-green-300',
    overdue: 'bg-red-50 text-red-700 border-red-300',
};

function fmt(amount, currency) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency || 'USD',
        minimumFractionDigits: 2,
    }).format(amount ?? 0);
}

function formatDate(str) {
    if (!str) return '—';
    const datePart = String(str).substring(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
    const d = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
        : new Date(str);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function Show({ invoice }) {
    const { flash } = usePage().props;
    const issuer = invoice.user;
    const currency = invoice.currency || 'USD';

    function handleDelete() {
        if (!confirm('Are you sure you want to delete this invoice? This action cannot be undone.')) return;
        router.delete(route('invoices.destroy', invoice.id));
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <Link href={route('invoices.index')} className="text-gray-400 hover:text-gray-600 text-sm shrink-0">To Invoices</Link>
                        <h2 className="text-lg sm:text-xl font-semibold text-gray-800">{invoice.invoice_number}</h2>
                        <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[invoice.status] ?? 'bg-gray-100 text-gray-600'}`}>
                            {invoice.status}
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-2 print:hidden">
                        <button
                            onClick={() => window.print()}
                            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gray-700 hover:bg-gray-50 transition"
                        >
                            Print / Save PDF
                        </button>
                        <Link href={route('invoices.edit', invoice.id)}>
                            <PrimaryButton>Edit</PrimaryButton>
                        </Link>
                        <button
                            onClick={handleDelete}
                            className="rounded-md border border-red-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-widest text-red-600 hover:bg-red-50 transition"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            }
        >
            <Head title={invoice.invoice_number} />

            {/* Print styles injected via a style tag */}
            <style>{`
                @media print {
                    nav, header, .print\\:hidden { display: none !important; }
                    body { background: white !important; }
                    .invoice-paper {
                        box-shadow: none !important;
                        border: none !important;
                        margin: 0 !important;
                        max-width: 100% !important;
                        padding: 24px !important;
                    }
                }
            `}</style>

            <div className="py-8 bg-gray-100 min-h-screen">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    {flash?.success && (
                        <div className="mb-4 rounded-md bg-green-50 px-4 py-3 text-sm text-green-700 border border-green-200 print:hidden">
                            {flash.success}
                        </div>
                    )}
                    <div className="invoice-paper rounded-lg bg-white shadow-sm border border-gray-200 p-5 sm:p-8 lg:p-12">

                        {/* ══════ HEADER ══════ */}
                        <div className="flex flex-col sm:flex-row sm:flex-wrap justify-between items-start gap-4 sm:gap-6 mb-6 sm:mb-8">
                            {/* Logo + Company */}
                            <div className="flex items-start gap-4">
                                <ApplicationLogo className="h-12 w-auto fill-current text-primary" />
                                <div>
                                    <p className="text-lg font-bold text-gray-900">{issuer?.company_name || issuer?.name}</p>
                                    {issuer?.company_address && (
                                        <p className="text-xs text-gray-500 mt-0.5 whitespace-pre-line">{issuer.company_address}</p>
                                    )}
                                    {issuer?.company_phone && <p className="text-xs text-gray-500">{issuer.company_phone}</p>}
                                    {issuer?.email && <p className="text-xs text-gray-500">{issuer.email}</p>}
                                    {issuer?.company_website && (
                                        <p className="text-xs text-gray-500">{issuer.company_website}</p>
                                    )}
                                    {issuer?.company_tax_id && (
                                        <p className="text-xs text-gray-500">Tax ID: {issuer.company_tax_id}</p>
                                    )}
                                </div>
                            </div>

                            {/* Invoice Title + Number */}
                            <div className="sm:text-right">
                                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-primary uppercase">INVOICE</h1>
                                <p className="mt-1 text-base font-mono font-semibold text-gray-700">{invoice.invoice_number}</p>
                                <div className="mt-3 text-xs text-gray-500 space-y-0.5">
                                    <div className="flex justify-end gap-6">
                                        <span className="font-semibold text-gray-700">Issue Date:</span>
                                        <span>{formatDate(invoice.issue_date)}</span>
                                    </div>
                                    {invoice.due_date && (
                                        <div className="flex justify-end gap-6">
                                            <span className="font-semibold text-gray-700">Due Date:</span>
                                            <span className={invoice.status === 'overdue' ? 'text-red-600 font-semibold' : ''}>
                                                {formatDate(invoice.due_date)}
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex justify-end gap-6">
                                        <span className="font-semibold text-gray-700">Currency:</span>
                                        <span>{currency}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ══════ BILL FROM / BILL TO ══════ */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 mb-6 sm:mb-8 p-4 sm:p-5 bg-gray-50 rounded-lg border border-gray-100">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">From</p>
                                <p className="font-semibold text-gray-900">{issuer?.company_name || issuer?.name}</p>
                                {issuer?.company_address && (
                                    <p className="text-sm text-gray-600 mt-0.5 whitespace-pre-line">{issuer.company_address}</p>
                                )}
                                {issuer?.company_phone && <p className="text-sm text-gray-600">{issuer.company_phone}</p>}
                                {issuer?.email && <p className="text-sm text-gray-600">{issuer.email}</p>}
                                {issuer?.company_website && <p className="text-sm text-gray-600">{issuer.company_website}</p>}
                                {issuer?.company_tax_id && <p className="text-sm text-gray-500 mt-1">Tax ID: {issuer.company_tax_id}</p>}
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Bill To</p>
                                <p className="font-semibold text-gray-900">{invoice.client_name}</p>
                                {invoice.client_address && (
                                    <p className="text-sm text-gray-600 mt-0.5 whitespace-pre-line">{invoice.client_address}</p>
                                )}
                                {invoice.client_phone && <p className="text-sm text-gray-600">{invoice.client_phone}</p>}
                                {invoice.client_email && <p className="text-sm text-gray-600">{invoice.client_email}</p>}
                            </div>
                        </div>

                        {/* ══════ LINE ITEMS TABLE ══════ */}
                        <div className="mb-6 sm:mb-8 overflow-x-auto -mx-5 sm:-mx-8 lg:-mx-12 px-5 sm:px-8 lg:px-12">
                            <table className="w-full min-w-[480px] text-sm border-collapse">
                                <thead>
                                    <tr className="bg-primary text-white1">
                                        <th className="px-4 py-3 text-left font-semibold rounded-tl-md">No</th>
                                        <th className="px-4 py-3 text-left font-semibold">Item / Description</th>
                                        <th className="px-4 py-3 text-right font-semibold">Quantity</th>
                                        <th className="px-4 py-3 text-right font-semibold">Unit Price</th>
                                        <th className="px-4 py-3 text-right font-semibold rounded-tr-md">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoice.items.map((item, idx) => (
                                        <tr key={item.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                            <td className="px-4 py-3 text-gray-500 border-b border-gray-100">{idx + 1}</td>
                                            <td className="px-4 py-3 border-b border-gray-100">
                                                <p className="font-medium text-gray-900">{item.item_name}</p>
                                                {item.description && (
                                                    <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-right text-gray-700 border-b border-gray-100">
                                                {parseFloat(item.quantity).toLocaleString()}
                                            </td>
                                            <td className="px-4 py-3 text-right text-gray-700 border-b border-gray-100">
                                                {fmt(item.unit_price, currency)}
                                            </td>
                                            <td className="px-4 py-3 text-right font-medium text-gray-900 border-b border-gray-100">
                                                {fmt(item.amount, currency)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* ══════ TOTALS ══════ */}
                        <div className="flex justify-end mb-8">
                            <div className="w-full max-w-xs">
                                <div className="space-y-1 text-sm">
                                    <div className="flex justify-between text-gray-600 py-1">
                                        <span>Subtotal</span>
                                        <span className="font-medium">{fmt(invoice.subtotal, currency)}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-600 py-1">
                                        <span>Tax ({invoice.tax_rate}%)</span>
                                        <span className="font-medium">{fmt(invoice.tax_amount, currency)}</span>
                                    </div>
                                    <div className="flex justify-between border-t-2 border-gray-900 pt-2 font-bold text-base text-gray-900">
                                        <span>Total</span>
                                        <span>{fmt(invoice.total, currency)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ══════ PAYMENTS ══════ */}
                        {invoice.payments && invoice.payments.length > 0 && (
                            <div className="mb-8">
                                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Payments Received</h3>
                                <div className="rounded-lg border border-green-200 bg-green-50 overflow-hidden">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-green-200">
                                                <th className="px-4 py-2 text-left text-xs font-semibold text-green-800">Payment Method</th>
                                                <th className="px-4 py-2 text-left text-xs font-semibold text-green-800">Transaction ID</th>
                                                <th className="px-4 py-2 text-left text-xs font-semibold text-green-800">Date</th>
                                                <th className="px-4 py-2 text-right text-xs font-semibold text-green-800">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {invoice.payments.map((pmt) => (
                                                <tr key={pmt.id} className="border-b border-green-100 last:border-0">
                                                    <td className="px-4 py-2 text-gray-700">{pmt.payment_method}</td>
                                                    <td className="px-4 py-2 text-gray-500 font-mono text-xs">
                                                        {pmt.transaction_number || '—'}
                                                    </td>
                                                    <td className="px-4 py-2 text-gray-500 text-xs">
                                                        {pmt.paid_at ? formatDate(pmt.paid_at) : '—'}
                                                    </td>
                                                    <td className="px-4 py-2 text-right text-green-700 font-semibold">
                                                        {fmt(pmt.amount_paid, currency)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Balance summary */}
                                <div className="flex justify-end mt-3">
                                    <div className="w-full max-w-xs space-y-1 text-sm">
                                        <div className="flex justify-between text-gray-600">
                                            <span>Total Paid</span>
                                            <span className="font-medium text-green-700">− {fmt(invoice.total_paid, currency)}</span>
                                        </div>
                                        <div className={`flex justify-between border-t-2 pt-2 font-bold text-base ${invoice.balance_due > 0.001 ? 'text-red-600 border-red-300' : 'text-green-700 border-green-300'}`}>
                                            <span>Balance Due</span>
                                            <span>{fmt(invoice.balance_due, currency)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ══════ NOTES ══════ */}
                        {invoice.notes && (
                            <div className="mb-8 rounded-lg border border-gray-200 bg-gray-50 p-4">
                                <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Notes</p>
                                <p className="text-sm text-gray-700 whitespace-pre-line">{invoice.notes}</p>
                            </div>
                        )}

                        {/* ══════ DIVIDER ══════ */}
                        <div className="border-t border-dashed border-gray-200 my-8" />

                        {/* ══════ THANK YOU ══════ */}
                        <div className="text-center">
                            <p className="text-xl font-semibold text-primary">Thank you for the collaboration!</p>
                            <p className="mt-1 text-sm text-gray-500">
                                We appreciate your trust and look forward to working with you again.
                            </p>
                            {issuer?.company_website && (
                                <p className="mt-2 text-xs text-gray-400">{issuer.company_website}</p>
                            )}
                        </div>

                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
