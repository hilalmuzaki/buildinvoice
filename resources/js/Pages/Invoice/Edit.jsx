import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import { Head, Link, useForm } from '@inertiajs/react';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'IDR', 'SGD', 'AUD', 'JPY', 'CNY'];

const emptyItem = { item_name: '', description: '', quantity: 1, unit_price: 0 };
const emptyPayment = { payment_method: '', transaction_number: '', amount_paid: 0, paid_at: '' };

function formatNumber(val) {
    const n = parseFloat(val) || 0;
    return n.toFixed(2);
}

export default function Edit({ invoice, issuer }) {
    const { data, setData, put, processing, errors } = useForm({
        issue_date:      invoice.issue_date ?? '',
        due_date:        invoice.due_date ?? '',
        client_name:     invoice.client_name ?? '',
        client_address:  invoice.client_address ?? '',
        client_email:    invoice.client_email ?? '',
        client_phone:    invoice.client_phone ?? '',
        currency:        invoice.currency ?? 'USD',
        tax_rate:        invoice.tax_rate ?? 0,
        status:          invoice.status ?? 'draft',
        notes:           invoice.notes ?? '',
        items: (invoice.items ?? []).map(item => ({
            item_name:   item.item_name,
            description: item.description ?? '',
            quantity:    item.quantity,
            unit_price:  item.unit_price,
        })),
        payments: (invoice.payments ?? []).map(p => ({
            payment_method:     p.payment_method,
            transaction_number: p.transaction_number ?? '',
            amount_paid:        p.amount_paid,
            paid_at:            p.paid_at ? p.paid_at.substring(0, 16) : '',
        })),
    });

    // --- Items helpers ---
    function addItem() {
        setData('items', [...data.items, { ...emptyItem }]);
    }
    function removeItem(idx) {
        setData('items', data.items.filter((_, i) => i !== idx));
    }
    function updateItem(idx, field, value) {
        const updated = data.items.map((item, i) =>
            i === idx ? { ...item, [field]: value } : item
        );
        setData('items', updated);
    }

    // --- Payments helpers ---
    function addPayment() {
        setData('payments', [...data.payments, { ...emptyPayment }]);
    }
    function removePayment(idx) {
        setData('payments', data.payments.filter((_, i) => i !== idx));
    }
    function updatePayment(idx, field, value) {
        const updated = data.payments.map((p, i) =>
            i === idx ? { ...p, [field]: value } : p
        );
        setData('payments', updated);
    }

    // --- Totals ---
    const subtotal = data.items.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0), 0);
    const taxAmount = subtotal * ((parseFloat(data.tax_rate) || 0) / 100);
    const total = subtotal + taxAmount;
    const totalPaid = data.payments.reduce((sum, p) => sum + (parseFloat(p.amount_paid) || 0), 0);
    const balanceDue = total - totalPaid;

    function handleSubmit(e) {
        e.preventDefault();
        put(route('invoices.update', invoice.id));
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex items-center gap-3">
                    <Link href={route('invoices.show', invoice.id)} className="text-gray-400 hover:text-gray-600 text-sm">← Back</Link>
                    <h2 className="text-xl font-semibold text-gray-800">Edit Invoice</h2>
                    <span className="text-sm text-gray-500 font-mono">{invoice.invoice_number}</span>
                </div>
            }
        >
            <Head title={`Edit ${invoice.invoice_number}`} />

            <div className="py-8">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <form onSubmit={handleSubmit} className="space-y-8">

                        {/* ── Section 1: Invoice Details ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Invoice Details</h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div>
                                    <InputLabel htmlFor="issue_date" value="Issue Date *" />
                                    <TextInput
                                        id="issue_date"
                                        type="date"
                                        className="mt-1 block w-full"
                                        value={data.issue_date}
                                        onChange={e => setData('issue_date', e.target.value)}
                                        required
                                    />
                                    <InputError message={errors.issue_date} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="due_date" value="Due Date" />
                                    <TextInput
                                        id="due_date"
                                        type="date"
                                        className="mt-1 block w-full"
                                        value={data.due_date}
                                        onChange={e => setData('due_date', e.target.value)}
                                    />
                                    <InputError message={errors.due_date} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="status" value="Status *" />
                                    <select
                                        id="status"
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
                                        value={data.status}
                                        onChange={e => setData('status', e.target.value)}
                                    >
                                        <option value="draft">Draft</option>
                                        <option value="sent">Sent</option>
                                        <option value="paid">Paid</option>
                                        <option value="overdue">Overdue</option>
                                    </select>
                                    <InputError message={errors.status} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="currency" value="Currency *" />
                                    <select
                                        id="currency"
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
                                        value={data.currency}
                                        onChange={e => setData('currency', e.target.value)}
                                    >
                                        {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                    <InputError message={errors.currency} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="tax_rate" value="Tax Rate (%)" />
                                    <TextInput
                                        id="tax_rate"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.01"
                                        className="mt-1 block w-full"
                                        value={data.tax_rate}
                                        onChange={e => setData('tax_rate', e.target.value)}
                                    />
                                    <InputError message={errors.tax_rate} className="mt-1" />
                                </div>
                            </div>
                        </div>

                        {/* ── Section 2: Bill To ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Bill To (Client)</h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <InputLabel htmlFor="client_name" value="Client Name *" />
                                    <TextInput
                                        id="client_name"
                                        className="mt-1 block w-full"
                                        value={data.client_name}
                                        onChange={e => setData('client_name', e.target.value)}
                                        placeholder="Company or individual name"
                                        required
                                    />
                                    <InputError message={errors.client_name} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="client_email" value="Client Email" />
                                    <TextInput
                                        id="client_email"
                                        type="email"
                                        className="mt-1 block w-full"
                                        value={data.client_email}
                                        onChange={e => setData('client_email', e.target.value)}
                                        placeholder="client@example.com"
                                    />
                                    <InputError message={errors.client_email} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="client_phone" value="Client Phone" />
                                    <TextInput
                                        id="client_phone"
                                        className="mt-1 block w-full"
                                        value={data.client_phone}
                                        onChange={e => setData('client_phone', e.target.value)}
                                        placeholder="+1 234 567 8900"
                                    />
                                    <InputError message={errors.client_phone} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="client_address" value="Client Address" />
                                    <textarea
                                        id="client_address"
                                        rows={3}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
                                        value={data.client_address}
                                        onChange={e => setData('client_address', e.target.value)}
                                        placeholder="Street, City, Country"
                                    />
                                    <InputError message={errors.client_address} className="mt-1" />
                                </div>
                            </div>
                        </div>

                        {/* ── Section 3: Items ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Line Items</h3>
                            <div className="space-y-3">
                                <div className="hidden sm:grid sm:grid-cols-12 gap-2 text-xs font-semibold text-gray-500 uppercase px-1">
                                    <div className="col-span-4">Item Name</div>
                                    <div className="col-span-3">Description</div>
                                    <div className="col-span-1 text-right">Qty</div>
                                    <div className="col-span-2 text-right">Unit Price</div>
                                    <div className="col-span-1 text-right">Amount</div>
                                    <div className="col-span-1"></div>
                                </div>
                                {data.items.map((item, idx) => (
                                    <div key={idx} className="grid grid-cols-12 gap-2 items-start">
                                        <div className="col-span-12 sm:col-span-4">
                                            <TextInput
                                                className="w-full text-sm"
                                                value={item.item_name}
                                                onChange={e => updateItem(idx, 'item_name', e.target.value)}
                                                placeholder="Item name"
                                                required
                                            />
                                            <InputError message={errors[`items.${idx}.item_name`]} className="mt-0.5" />
                                        </div>
                                        <div className="col-span-12 sm:col-span-3">
                                            <TextInput
                                                className="w-full text-sm"
                                                value={item.description}
                                                onChange={e => updateItem(idx, 'description', e.target.value)}
                                                placeholder="Optional description"
                                            />
                                        </div>
                                        <div className="col-span-4 sm:col-span-1">
                                            <TextInput
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                className="w-full text-sm text-right"
                                                value={item.quantity}
                                                onChange={e => updateItem(idx, 'quantity', e.target.value)}
                                            />
                                            <InputError message={errors[`items.${idx}.quantity`]} className="mt-0.5" />
                                        </div>
                                        <div className="col-span-5 sm:col-span-2">
                                            <TextInput
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                className="w-full text-sm text-right"
                                                value={item.unit_price}
                                                onChange={e => updateItem(idx, 'unit_price', e.target.value)}
                                            />
                                            <InputError message={errors[`items.${idx}.unit_price`]} className="mt-0.5" />
                                        </div>
                                        <div className="col-span-2 sm:col-span-1 flex items-center justify-end text-sm font-medium text-gray-700 pt-2">
                                            {formatNumber((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
                                        </div>
                                        <div className="col-span-1 flex items-center justify-center pt-1">
                                            {data.items.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(idx)}
                                                    className="text-red-400 hover:text-red-600 text-lg leading-none"
                                                    title="Remove item"
                                                >×</button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                <InputError message={errors.items} className="mt-1" />
                            </div>
                            <button type="button" onClick={addItem} className="mt-4 text-sm text-primary hover:underline font-medium">
                                + Add Line Item
                            </button>
                            <div className="mt-6 flex justify-end">
                                <div className="w-full max-w-xs space-y-1 text-sm">
                                    <div className="flex justify-between text-gray-600">
                                        <span>Subtotal</span>
                                        <span className="font-medium">{data.currency} {formatNumber(subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-600">
                                        <span>Tax ({data.tax_rate || 0}%)</span>
                                        <span className="font-medium">{data.currency} {formatNumber(taxAmount)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-gray-200 pt-1 font-semibold text-gray-800 text-base">
                                        <span>Total</span>
                                        <span>{data.currency} {formatNumber(total)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── Section 4: Payments ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                            <h3 className="mb-1 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Payments Received</h3>
                            <p className="text-xs text-gray-500 mb-4">Optional. Add if partial or full payment has already been made.</p>

                            {data.payments.length === 0 ? (
                                <p className="text-sm text-gray-400 italic">No payments recorded.</p>
                            ) : (
                                <div className="space-y-3">
                                    <div className="hidden sm:grid sm:grid-cols-12 gap-2 text-xs font-semibold text-gray-500 uppercase px-1">
                                        <div className="col-span-3">Payment Method</div>
                                        <div className="col-span-3">Transaction #</div>
                                        <div className="col-span-2">Amount Paid</div>
                                        <div className="col-span-3">Paid At</div>
                                        <div className="col-span-1"></div>
                                    </div>
                                    {data.payments.map((pmt, idx) => (
                                        <div key={idx} className="grid grid-cols-12 gap-2 items-start">
                                            <div className="col-span-12 sm:col-span-3">
                                                <TextInput
                                                    className="w-full text-sm"
                                                    value={pmt.payment_method}
                                                    onChange={e => updatePayment(idx, 'payment_method', e.target.value)}
                                                    placeholder="e.g. Bank Transfer BCA"
                                                    required
                                                />
                                                <InputError message={errors[`payments.${idx}.payment_method`]} className="mt-0.5" />
                                            </div>
                                            <div className="col-span-6 sm:col-span-3">
                                                <TextInput
                                                    className="w-full text-sm"
                                                    value={pmt.transaction_number}
                                                    onChange={e => updatePayment(idx, 'transaction_number', e.target.value)}
                                                    placeholder="TXN-123456"
                                                />
                                            </div>
                                            <div className="col-span-6 sm:col-span-2">
                                                <TextInput
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    className="w-full text-sm text-right"
                                                    value={pmt.amount_paid}
                                                    onChange={e => updatePayment(idx, 'amount_paid', e.target.value)}
                                                />
                                                <InputError message={errors[`payments.${idx}.amount_paid`]} className="mt-0.5" />
                                            </div>
                                            <div className="col-span-11 sm:col-span-3">
                                                <TextInput
                                                    type="datetime-local"
                                                    className="w-full text-sm"
                                                    value={pmt.paid_at}
                                                    onChange={e => updatePayment(idx, 'paid_at', e.target.value)}
                                                />
                                            </div>
                                            <div className="col-span-1 flex items-center justify-center pt-1">
                                                <button
                                                    type="button"
                                                    onClick={() => removePayment(idx)}
                                                    className="text-red-400 hover:text-red-600 text-lg leading-none"
                                                    title="Remove payment"
                                                >×</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <button type="button" onClick={addPayment} className="mt-4 text-sm text-primary hover:underline font-medium">
                                + Add Payment
                            </button>

                            {data.payments.length > 0 && (
                                <div className="mt-6 flex justify-end">
                                    <div className="w-full max-w-xs space-y-1 text-sm">
                                        <div className="flex justify-between text-gray-600">
                                            <span>Invoice Total</span>
                                            <span className="font-medium">{data.currency} {formatNumber(total)}</span>
                                        </div>
                                        <div className="flex justify-between text-green-700">
                                            <span>Total Paid</span>
                                            <span className="font-medium">− {data.currency} {formatNumber(totalPaid)}</span>
                                        </div>
                                        <div className={`flex justify-between border-t border-gray-200 pt-1 font-semibold text-base ${balanceDue > 0.001 ? 'text-red-600' : 'text-green-700'}`}>
                                            <span>Balance Due</span>
                                            <span>{data.currency} {formatNumber(balanceDue)}</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── Section 5: Notes ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Notes</h3>
                            <textarea
                                rows={4}
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
                                value={data.notes}
                                onChange={e => setData('notes', e.target.value)}
                                placeholder="Payment instructions, terms, or any additional information…"
                            />
                            <InputError message={errors.notes} className="mt-1" />
                        </div>

                        {/* ── Actions ── */}
                        <div className="flex items-center justify-end gap-3 pb-4">
                            <Link
                                href={route('invoices.show', invoice.id)}
                                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gray-700 hover:bg-gray-50 transition"
                            >
                                Cancel
                            </Link>
                            <PrimaryButton type="submit" disabled={processing}>
                                {processing ? 'Saving…' : 'Update Invoice'}
                            </PrimaryButton>
                        </div>

                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
