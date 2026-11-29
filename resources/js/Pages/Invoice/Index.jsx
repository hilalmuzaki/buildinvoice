import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

const STATUS_STYLES = {
    draft:   'bg-gray-100 text-gray-700',
    sent:    'bg-blue-100 text-blue-700',
    paid:    'bg-green-100 text-green-700',
    overdue: 'bg-red-100 text-red-700',
};

function StatusBadge({ status }) {
    return (
        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[status] ?? 'bg-gray-100 text-gray-600'}`}>
            {status}
        </span>
    );
}

function formatCurrency(amount, currency) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(amount ?? 0);
}

export default function Index({ invoices, filters }) {
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    function applyFilters(e) {
        e.preventDefault();
        router.get(route('invoices.index'), { search, status }, { preserveState: true, replace: true });
    }

    function handleDelete(id) {
        if (!confirm('Are you sure you want to delete this invoice? This action cannot be undone.')) return;
        router.delete(route('invoices.destroy', id));
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg sm:text-xl font-semibold text-gray-800">Invoices</h2>
                    <Link href={route('invoices.create')}>
                        <PrimaryButton>+ New Invoice</PrimaryButton>
                    </Link>
                </div>
            }
        >
            <Head title="Invoices" />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                    {/* Flash message */}
                    {flash?.success && (
                        <div className="mb-4 rounded-md bg-green-50 px-4 py-3 text-sm text-green-700 border border-green-200">
                            {flash.success}
                        </div>
                    )}

                    {/* Filters */}
                    <form onSubmit={applyFilters} className="mb-6 flex flex-col sm:flex-row flex-wrap gap-3 sm:items-end">
                        <div className="flex-1 min-w-0 sm:min-w-48">
                            <label className="block text-xs font-medium text-gray-500 mb-1">Search</label>
                            <input
                                type="text"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Invoice number or client name…"
                                className="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-primary focus:ring-primary"
                            />
                        </div>
                        <div className="flex gap-3 items-end">
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
                                <select
                                    value={status}
                                    onChange={e => setStatus(e.target.value)}
                                    className="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-primary focus:ring-primary"
                                >
                                    <option value="">All Statuses</option>
                                    <option value="draft">Draft</option>
                                    <option value="sent">Sent</option>
                                    <option value="paid">Paid</option>
                                    <option value="overdue">Overdue</option>
                                </select>
                            </div>
                            <PrimaryButton type="submit">Filter</PrimaryButton>
                        </div>
                    </form>

                    {/* Table — desktop/tablet */}
                    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
                        {invoices.data.length === 0 ? (
                            <div className="py-16 text-center text-gray-400">
                                <p className="text-lg font-medium">No invoices found</p>
                                <p className="mt-1 text-sm">Create your first invoice to get started.</p>
                            </div>
                        ) : (
                            <>
                                {/* Desktop table (md+) */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-600">Invoice #</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-600">Client</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-600">Issue Date</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-600">Due Date</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">Total</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">Balance Due</th>
                                                <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                                                <th className="px-4 py-3 text-center font-semibold text-gray-600">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {invoices.data.map((inv) => (
                                                <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-4 py-3 font-mono text-primary font-medium whitespace-nowrap">
                                                        <Link href={route('invoices.show', inv.id)} className="hover:underline">
                                                            {inv.invoice_number}
                                                        </Link>
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-800 max-w-[160px] truncate">{inv.client_name}</td>
                                                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{inv.issue_date}</td>
                                                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{inv.due_date ?? '—'}</td>
                                                    <td className="px-4 py-3 text-right text-gray-800 font-medium whitespace-nowrap">
                                                        {formatCurrency(inv.total, inv.currency)}
                                                    </td>
                                                    <td className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${inv.balance_due > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                                        {formatCurrency(inv.balance_due, inv.currency)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <StatusBadge status={inv.status} />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex justify-center gap-2">
                                                            <Link
                                                                href={route('invoices.show', inv.id)}
                                                                className="rounded px-2 py-1 text-xs font-medium text-primary hover:bg-blue-50 border border-primary"
                                                            >
                                                                View
                                                            </Link>
                                                            <Link
                                                                href={route('invoices.edit', inv.id)}
                                                                className="rounded px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-300"
                                                            >
                                                                Edit
                                                            </Link>
                                                            <button
                                                                onClick={() => handleDelete(inv.id)}
                                                                className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-300"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile / tablet card list (< md) */}
                                <div className="md:hidden divide-y divide-gray-100">
                                    {invoices.data.map((inv) => (
                                        <div key={inv.id} className="p-4 hover:bg-gray-50 transition-colors">
                                            <div className="flex items-start justify-between gap-2 mb-2">
                                                <div>
                                                    <Link
                                                        href={route('invoices.show', inv.id)}
                                                        className="font-mono font-semibold text-primary hover:underline text-sm"
                                                    >
                                                        {inv.invoice_number}
                                                    </Link>
                                                    <p className="text-sm font-medium text-gray-800 mt-0.5">{inv.client_name}</p>
                                                </div>
                                                <StatusBadge status={inv.status} />
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-gray-500 mb-3">
                                                <span>Issue: <span className="text-gray-700">{inv.issue_date}</span></span>
                                                <span>Due: <span className="text-gray-700">{inv.due_date ?? '—'}</span></span>
                                                <span>Total: <span className="font-semibold text-gray-800">{formatCurrency(inv.total, inv.currency)}</span></span>
                                                <span>Balance: <span className={`font-semibold ${inv.balance_due > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(inv.balance_due, inv.currency)}</span></span>
                                            </div>
                                            <div className="flex gap-2">
                                                <Link
                                                    href={route('invoices.show', inv.id)}
                                                    className="flex-1 text-center rounded px-2 py-1.5 text-xs font-medium text-primary hover:bg-blue-50 border border-primary"
                                                >
                                                    View
                                                </Link>
                                                <Link
                                                    href={route('invoices.edit', inv.id)}
                                                    className="flex-1 text-center rounded px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 border border-gray-300"
                                                >
                                                    Edit
                                                </Link>
                                                <button
                                                    onClick={() => handleDelete(inv.id)}
                                                    className="flex-1 rounded px-2 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-300"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Pagination */}
                    {invoices.last_page > 1 && (
                        <div className="mt-4 flex flex-wrap justify-center gap-1">
                            {invoices.links.map((link, i) => (
                                <Link
                                    key={i}
                                    href={link.url ?? '#'}
                                    className={`rounded px-3 py-1 text-sm border ${
                                        link.active
                                            ? 'bg-primary text-white1 border-primary'
                                            : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                                    } ${!link.url ? 'opacity-40 pointer-events-none' : ''}`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}

                </div>
            </div>
        </AuthenticatedLayout>
    );
}
