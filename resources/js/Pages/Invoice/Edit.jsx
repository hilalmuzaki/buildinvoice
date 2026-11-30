import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import NumericInput from '@/Components/NumericInput';
import { fmtMoney, fmtQty } from '@/utils/numericFormat';
import { Head, Link, useForm } from '@inertiajs/react';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'IDR', 'SGD', 'AUD', 'JPY', 'CNY'];

const emptyItem = { item_name: '', description: '', quantity: 1, unit_price: 0 };
const emptyPayment = { payment_method: '', transaction_number: '', amount_paid: 0, paid_at: '' };

function displayAmt(val) {
    return fmtMoney(val);
}

export default function Edit({ invoice, issuer }) {
    const { data, setData, put, processing, errors } = useForm({
        issue_date:      invoice.issue_date ? String(invoice.issue_date).substring(0, 10) : '',
        due_date:        invoice.due_date ? String(invoice.due_date).substring(0, 10) : '',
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

    function addItem() { setData('items', [...data.items, { ...emptyItem }]); }
    function removeItem(idx) { setData('items', data.items.filter((_, i) => i !== idx)); }
    function updateItem(idx, field, value) {
        setData('items', data.items.map((item, i) => i === idx ? { ...item, [field]: value } : item));
    }

    function addPayment() { setData('payments', [...data.payments, { ...emptyPayment }]); }
    function removePayment(idx) { setData('payments', data.payments.filter((_, i) => i !== idx)); }
    function updatePayment(idx, field, value) {
        setData('payments', data.payments.map((p, i) => i === idx ? { ...p, [field]: value } : p));
    }

    const subtotal = data.items.reduce((s, item) => s + (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0), 0);
    const taxAmount = subtotal * ((parseFloat(data.tax_rate) || 0) / 100);
    const total = subtotal + taxAmount;
    const totalPaid = data.payments.reduce((s, p) => s + (parseFloat(p.amount_paid) || 0), 0);
    const balanceDue = total - totalPaid;

    function handleSubmit(e) {
        e.preventDefault();
        put(route('invoices.update', invoice.id));
    }

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <Link href={route('invoices.show', invoice.id)} className="text-gray-400 hover:text-gray-600 text-sm shrink-0">← Back</Link>
                    <h2 className="text-lg sm:text-xl font-semibold text-gray-800">Edit Invoice</h2>
                    <span className="text-sm text-gray-500 font-mono">{invoice.invoice_number}</span>
                </div>
            }
        >
            <Head title={`Edit ${invoice.invoice_number}`} />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* ── Section 1: Invoice Details ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Invoice Details</h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <div>
                                    <InputLabel htmlFor="issue_date" value="Issue Date *" />
                                    <TextInput id="issue_date" type="date" className="mt-1 block w-full"
                                        value={data.issue_date} onChange={e => setData('issue_date', e.target.value)} required />
                                    <InputError message={errors.issue_date} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="due_date" value="Due Date" />
                                    <TextInput id="due_date" type="date" className="mt-1 block w-full"
                                        value={data.due_date} onChange={e => setData('due_date', e.target.value)} />
                                    <InputError message={errors.due_date} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="status" value="Status *" />
                                    <select id="status" value={data.status} onChange={e => setData('status', e.target.value)}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm">
                                        <option value="draft">Draft</option>
                                        <option value="sent">Sent</option>
                                        <option value="paid">Paid</option>
                                        <option value="overdue">Overdue</option>
                                    </select>
                                    <InputError message={errors.status} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="currency" value="Currency *" />
                                    <select id="currency" value={data.currency} onChange={e => setData('currency', e.target.value)}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm">
                                        {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                    <InputError message={errors.currency} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="tax_rate" value="Tax Rate (%)" />
                                    <NumericInput id="tax_rate" type="money" className="mt-1 block w-full"
                                        value={data.tax_rate}
                                        onChange={v => setData('tax_rate', v)} />
                                    <InputError message={errors.tax_rate} className="mt-1" />
                                </div>
                            </div>
                        </div>

                        {/* ── Section 2: Bill To ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Bill To (Client)</h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <InputLabel htmlFor="client_name" value="Client Name *" />
                                    <TextInput id="client_name" className="mt-1 block w-full" value={data.client_name}
                                        onChange={e => setData('client_name', e.target.value)} placeholder="Company or individual name" required />
                                    <InputError message={errors.client_name} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="client_email" value="Client Email" />
                                    <TextInput id="client_email" type="email" className="mt-1 block w-full" value={data.client_email}
                                        onChange={e => setData('client_email', e.target.value)} placeholder="client@example.com" />
                                    <InputError message={errors.client_email} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="client_phone" value="Client Phone" />
                                    <TextInput id="client_phone" className="mt-1 block w-full" value={data.client_phone}
                                        onChange={e => setData('client_phone', e.target.value)} placeholder="+1 234 567 8900" />
                                    <InputError message={errors.client_phone} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="client_address" value="Client Address" />
                                    <textarea id="client_address" rows={3} value={data.client_address}
                                        onChange={e => setData('client_address', e.target.value)} placeholder="Street, City, Country"
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm" />
                                    <InputError message={errors.client_address} className="mt-1" />
                                </div>
                            </div>
                        </div>

                        {/* ── Section 3: Line Items ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Line Items</h3>

                            {/* Column headers — desktop only */}
                            <div className="hidden lg:grid lg:grid-cols-12 gap-2 text-xs font-semibold text-gray-500 uppercase px-1 mb-1">
                                <div className="col-span-4">Item Name</div>
                                <div className="col-span-3">Description</div>
                                <div className="col-span-1 text-right">Qty</div>
                                <div className="col-span-2 text-right">Unit Price</div>
                                <div className="col-span-1 text-right">Amount</div>
                                <div className="col-span-1"></div>
                            </div>

                            <div className="space-y-3">
                                {data.items.map((item, idx) => (
                                    <div key={idx} className="rounded-md border border-gray-100 bg-gray-50 p-3 lg:p-0 lg:bg-transparent lg:border-0">
                                        {/* Mobile/tablet: stacked layout */}
                                        <div className="lg:hidden space-y-2">
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs font-semibold text-gray-500 uppercase">Item {idx + 1}</span>
                                                {data.items.length > 1 && (
                                                    <button type="button" onClick={() => removeItem(idx)}
                                                        className="text-red-400 hover:text-red-600 text-sm font-medium">Remove</button>
                                                )}
                                            </div>
                                            <TextInput className="w-full text-sm" value={item.item_name}
                                                onChange={e => updateItem(idx, 'item_name', e.target.value)} placeholder="Item name" required />
                                            <InputError message={errors[`items.${idx}.item_name`]} className="mt-0.5" />
                                            <TextInput className="w-full text-sm" value={item.description}
                                                onChange={e => updateItem(idx, 'description', e.target.value)} placeholder="Description (optional)" />
                                            <div className="grid grid-cols-3 gap-2">
                                                <div>
                                                    <label className="text-xs text-gray-500">Qty</label>
                                                    <NumericInput type="qty" className="w-full text-sm text-right mt-0.5"
                                                        value={item.quantity}
                                                        onChange={v => updateItem(idx, 'quantity', v)} />
                                                    <InputError message={errors[`items.${idx}.quantity`]} className="mt-0.5" />
                                                </div>
                                                <div>
                                                    <label className="text-xs text-gray-500">Unit Price</label>
                                                    <NumericInput type="money" className="w-full text-sm text-right mt-0.5"
                                                        value={item.unit_price}
                                                        onChange={v => updateItem(idx, 'unit_price', v)} />
                                                    <InputError message={errors[`items.${idx}.unit_price`]} className="mt-0.5" />
                                                </div>
                                                <div>
                                                    <label className="text-xs text-gray-500">Amount</label>
                                                    <div className="mt-0.5 flex h-9 items-center justify-end text-sm font-semibold text-gray-800 bg-white border border-gray-300 rounded-md px-3">
                                                        {displayAmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Desktop: inline grid row */}
                                        <div className="hidden lg:grid lg:grid-cols-12 gap-2 items-start">
                                            <div className="col-span-4">
                                                <TextInput className="w-full text-sm" value={item.item_name}
                                                    onChange={e => updateItem(idx, 'item_name', e.target.value)} placeholder="Item name" required />
                                                <InputError message={errors[`items.${idx}.item_name`]} className="mt-0.5" />
                                            </div>
                                            <div className="col-span-3">
                                                <TextInput className="w-full text-sm" value={item.description}
                                                    onChange={e => updateItem(idx, 'description', e.target.value)} placeholder="Description" />
                                            </div>
                                            <div className="col-span-1">
                                                <NumericInput type="qty" className="w-full text-sm text-right"
                                                    value={item.quantity}
                                                    onChange={v => updateItem(idx, 'quantity', v)} />
                                                <InputError message={errors[`items.${idx}.quantity`]} className="mt-0.5" />
                                            </div>
                                            <div className="col-span-2">
                                                <NumericInput type="money" className="w-full text-sm text-right"
                                                    value={item.unit_price}
                                                    onChange={v => updateItem(idx, 'unit_price', v)} />
                                                <InputError message={errors[`items.${idx}.unit_price`]} className="mt-0.5" />
                                            </div>
                                            <div className="col-span-1 flex items-center justify-end text-sm font-medium text-gray-700 pt-2">
                                                {displayAmt((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
                                            </div>
                                            <div className="col-span-1 flex items-center justify-center pt-1">
                                                {data.items.length > 1 && (
                                                    <button type="button" onClick={() => removeItem(idx)}
                                                        className="text-red-400 hover:text-red-600 text-lg leading-none" title="Remove">×</button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <InputError message={errors.items} className="mt-1" />
                            </div>

                            <button type="button" onClick={addItem} className="mt-4 text-sm text-primary hover:underline font-medium">
                                + Add Line Item
                            </button>

                            {/* Totals */}
                            <div className="mt-6 flex justify-end">
                                <div className="w-full max-w-xs space-y-1 text-sm">
                                    <div className="flex justify-between text-gray-600">
                                        <span>Subtotal</span>
                                        <span className="font-medium">{data.currency} {displayAmt(subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-gray-600">
                                        <span>Tax ({fmtQty(data.tax_rate || 0)}%)</span>
                                        <span className="font-medium">{data.currency} {displayAmt(taxAmount)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-gray-200 pt-1 font-semibold text-gray-800 text-base">
                                        <span>Total</span>
                                        <span>{data.currency} {displayAmt(total)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ── Section 4: Payments ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
                            <h3 className="mb-1 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Payments Received</h3>
                            <p className="text-xs text-gray-500 mb-4">Optional. Add if partial or full payment has already been made.</p>

                            {data.payments.length === 0 ? (
                                <p className="text-sm text-gray-400 italic">No payments recorded.</p>
                            ) : (
                                <div className="space-y-3">
                                    {data.payments.map((pmt, idx) => (
                                        <div key={idx} className="rounded-md border border-gray-100 bg-gray-50 p-3">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-xs font-semibold text-gray-500 uppercase">Payment {idx + 1}</span>
                                                <button type="button" onClick={() => removePayment(idx)}
                                                    className="text-red-400 hover:text-red-600 text-sm font-medium">Remove</button>
                                            </div>
                                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                <div>
                                                    <label className="text-xs text-gray-500">Payment Method *</label>
                                                    <TextInput className="w-full text-sm mt-0.5" value={pmt.payment_method}
                                                        onChange={e => updatePayment(idx, 'payment_method', e.target.value)}
                                                        placeholder="e.g. Bank Transfer BCA" required />
                                                    <InputError message={errors[`payments.${idx}.payment_method`]} className="mt-0.5" />
                                                </div>
                                                <div>
                                                    <label className="text-xs text-gray-500">Transaction #</label>
                                                    <TextInput className="w-full text-sm mt-0.5" value={pmt.transaction_number}
                                                        onChange={e => updatePayment(idx, 'transaction_number', e.target.value)}
                                                        placeholder="TXN-123456" />
                                                    <InputError message={errors[`payments.${idx}.transaction_number`]} className="mt-0.5" />
                                                </div>
                                                <div>
                                                    <label className="text-xs text-gray-500">Amount Paid *</label>
                                                    <NumericInput type="money" className="w-full text-sm mt-0.5"
                                                        value={pmt.amount_paid}
                                                        onChange={v => updatePayment(idx, 'amount_paid', v)} />
                                                    <InputError message={errors[`payments.${idx}.amount_paid`]} className="mt-0.5" />
                                                </div>
                                                <div>
                                                    <label className="text-xs text-gray-500">Paid At</label>
                                                    <TextInput type="datetime-local" className="w-full text-sm mt-0.5"
                                                        value={pmt.paid_at} onChange={e => updatePayment(idx, 'paid_at', e.target.value)} />
                                                    <InputError message={errors[`payments.${idx}.paid_at`]} className="mt-0.5" />
                                                </div>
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
                                            <span className="font-medium">{data.currency} {displayAmt(total)}</span>
                                        </div>
                                        <div className="flex justify-between text-green-700">
                                            <span>Total Paid</span>
                                            <span className="font-medium">− {data.currency} {displayAmt(totalPaid)}</span>
                                        </div>
                                        <div className={`flex justify-between border-t border-gray-200 pt-1 font-semibold text-base ${balanceDue > 0.001 ? 'text-red-600' : 'text-green-700'}`}>
                                            <span>Balance Due</span>
                                            <span>{data.currency} {displayAmt(balanceDue)}</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── Section 5: Notes ── */}
                        <div className="rounded-lg border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
                            <h3 className="mb-4 text-base font-semibold text-gray-800 border-b border-gray-100 pb-2">Notes</h3>
                            <textarea rows={4} value={data.notes} onChange={e => setData('notes', e.target.value)}
                                placeholder="Payment instructions, terms, or any additional information…"
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm" />
                            <InputError message={errors.notes} className="mt-1" />
                        </div>

                        {/* ── Actions ── */}
                        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pb-4">
                            <Link href={route('invoices.show', invoice.id)}
                                className="text-center rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-widest text-gray-700 hover:bg-gray-50 transition">
                                Cancel
                            </Link>
                            <PrimaryButton type="submit" disabled={processing} className="justify-center">
                                {processing ? 'Saving…' : 'Update Invoice'}
                            </PrimaryButton>
                        </div>

                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
