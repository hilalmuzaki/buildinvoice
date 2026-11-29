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
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-gray-800">Invoices</h2>
                    <Link href={route('invoices.create')}>
                        <PrimaryButton>+ New Invoice</PrimaryButton>
                    </Link>
                </div>
            }
        >
            <Head title="Invoices" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                    {/* Flash message */}
                    {flash?.success && (
                        <div className="mb-4 rounded-md bg-green-50 px-4 py-3 text-sm text-green-700 border border-green-200">
                            {flash.success}
                        </div>
                    )}

                    {/* Filters */}
                    <form onSubmit={applyFilters} className="mb-6 flex flex-wrap gap-3 items-end">
                        <div className="flex-1 min-w-48">
                            <label className="block text-xs font-medium text-gray-500 mb-1">Search</label>
                            <input
                                type="text"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Invoice number or client name…"
                                className="w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-primary focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
                            <select
                                value={status}
                                onChange={e => setStatus(e.target.value)}
                                className="rounded-md border-gray-300 text-sm shadow-sm focus:border-primary focus:ring-primary"
                            >
                                <option value="">All Statuses</option>
                                <option value="draft">Draft</option>
                                <option value="sent">Sent</option>
                                <option value="paid">Paid</option>
                                <option value="overdue">Overdue</option>
                            </select>
                        </div>
                        <PrimaryButton type="submit">Filter</PrimaryButton>
                    </form>

                    {/* Table */}
                    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                        {invoices.data.length === 0 ? (
                            <div className="py-16 text-center text-gray-400">
                                <p className="text-lg font-medium">No invoices found</p>
                                <p className="mt-1 text-sm">Create your first invoice to get started.</p>
                            </div>
                        ) : (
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
                                            <td className="px-4 py-3 font-mono text-primary font-medium">
                                                <Link href={route('invoices.show', inv.id)} className="hover:underline">
                                                    {inv.invoice_number}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3 text-gray-800">{inv.client_name}</td>
                                            <td className="px-4 py-3 text-gray-600">{inv.issue_date}</td>
                                            <td className="px-4 py-3 text-gray-600">{inv.due_date ?? '—'}</td>
                                            <td className="px-4 py-3 text-right text-gray-800 font-medium">
                                                {formatCurrency(inv.total, inv.currency)}
                                            </td>
                                            <td className={`px-4 py-3 text-right font-semibold ${inv.balance_due > 0 ? 'text-red-600' : 'text-green-600'}`}>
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
                        )}
                    </div>

                    {/* Pagination */}
                    {invoices.last_page > 1 && (
                        <div className="mt-4 flex justify-center gap-1">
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
