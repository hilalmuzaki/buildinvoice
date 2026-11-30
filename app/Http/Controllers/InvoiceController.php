<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\InvoicePayment;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class InvoiceController extends Controller
{
    /**
     * Display a listing of the invoices.
     */
    public function index(Request $request)
    {
        $query = Invoice::with(['items', 'payments'])
            ->where('user_id', $request->user()->id)
            ->orderByDesc('issue_date')
            ->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('invoice_number', 'like', "%{$search}%")
                  ->orWhere('client_name', 'like', "%{$search}%");
            });
        }

        $invoices = $query->paginate(15)->withQueryString();

        // Append computed attributes
        $invoices->through(function ($invoice) {
            $invoice->append(['subtotal', 'tax_amount', 'total', 'total_paid', 'balance_due']);
            return $invoice;
        });

        return Inertia::render('Invoice/Index', [
            'invoices' => $invoices,
            'filters'  => $request->only(['status', 'search']),
        ]);
    }

    /**
     * Show the form for creating a new invoice.
     */
    public function create()
    {
        return Inertia::render('Invoice/Create', [
            'issuer' => request()->user()->only([
                'name', 'email', 'company_name', 'company_address',
                'company_phone', 'company_website', 'company_tax_id',
            ]),
            'defaultIssueDate' => Carbon::today()->toDateString(),
            'suggestedNumber'  => Invoice::generateNumber(Carbon::today()),
        ]);
    }

    /**
     * Store a newly created invoice.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'issue_date'          => ['required', 'date'],
            'due_date'            => ['nullable', 'date', 'after_or_equal:issue_date'],
            'client_name'         => ['required', 'string', 'max:255'],
            'client_address'      => ['nullable', 'string'],
            'client_email'        => ['nullable', 'email', 'max:255'],
            'client_phone'        => ['nullable', 'string', 'max:50'],
            'currency'            => ['required', 'string', 'max:10'],
            'tax_rate'            => ['required', 'numeric', 'min:0', 'max:100'],
            'status'              => ['required', 'in:draft,sent,paid,overdue'],
            'notes'               => ['nullable', 'string'],
            'items'               => ['required', 'array', 'min:1'],
            'items.*.item_name'   => ['required', 'string', 'max:255'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.quantity'    => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price'  => ['required', 'numeric', 'min:0'],
            'payments'                       => ['nullable', 'array'],
            'payments.*.payment_method'      => ['required_with:payments', 'string', 'max:255'],
            'payments.*.transaction_number'  => ['nullable', 'string', 'max:255'],
            'payments.*.amount_paid'         => ['required_with:payments', 'numeric', 'min:0'],
            'payments.*.paid_at'             => ['nullable', 'date'],
        ]);

        $issueDate = Carbon::parse($validated['issue_date']);

        $invoice = DB::transaction(function () use ($request, $validated, $issueDate) {
            $invoice = Invoice::create([
                'user_id'        => $request->user()->id,
                'invoice_number' => Invoice::generateNumber($issueDate),
                'issue_date'     => $validated['issue_date'],
                'due_date'       => $validated['due_date'] ?? null,
                'client_name'    => $validated['client_name'],
                'client_address' => $validated['client_address'] ?? null,
                'client_email'   => $validated['client_email'] ?? null,
                'client_phone'   => $validated['client_phone'] ?? null,
                'currency'       => $validated['currency'],
                'tax_rate'       => $validated['tax_rate'],
                'status'         => $validated['status'],
                'notes'          => $validated['notes'] ?? null,
            ]);

            foreach ($validated['items'] as $item) {
                $invoice->items()->create([
                    'item_name'   => $item['item_name'],
                    'description' => $item['description'] ?? null,
                    'quantity'    => $item['quantity'],
                    'unit_price'  => $item['unit_price'],
                ]);
            }

            if (!empty($validated['payments'])) {
                foreach ($validated['payments'] as $payment) {
                    $invoice->payments()->create([
                        'payment_method'     => $payment['payment_method'],
                        'transaction_number' => $payment['transaction_number'] ?? null,
                        'amount_paid'        => $payment['amount_paid'],
                        'paid_at'            => $payment['paid_at'] ?? null,
                    ]);
                }
            }

            return $invoice;
        });

        return redirect()->route('invoices.show', $invoice)
            ->with('success', 'Invoice created successfully.');
    }

    /**
     * Display the specified invoice.
     */
    public function show(Invoice $invoice)
    {
        $this->authorizeInvoice($invoice);

        $invoice->load(['items', 'payments', 'user']);
        $invoice->append(['subtotal', 'tax_amount', 'total', 'total_paid', 'balance_due']);
        $invoice->items->each(fn($item) => $item->append('amount'));

        return Inertia::render('Invoice/Show', [
            'invoice' => $invoice,
        ]);
    }

    /**
     * Show the form for editing the specified invoice.
     */
    public function edit(Invoice $invoice)
    {
        $this->authorizeInvoice($invoice);

        $invoice->load(['items', 'payments']);

        return Inertia::render('Invoice/Edit', [
            'invoice' => $invoice,
            'issuer'  => request()->user()->only([
                'name', 'email', 'company_name', 'company_address',
                'company_phone', 'company_website', 'company_tax_id',
            ]),
        ]);
    }

    /**
     * Update the specified invoice.
     */
    public function update(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($invoice);

        $validated = $request->validate([
            'issue_date'          => ['required', 'date'],
            'due_date'            => ['nullable', 'date', 'after_or_equal:issue_date'],
            'client_name'         => ['required', 'string', 'max:255'],
            'client_address'      => ['nullable', 'string'],
            'client_email'        => ['nullable', 'email', 'max:255'],
            'client_phone'        => ['nullable', 'string', 'max:50'],
            'currency'            => ['required', 'string', 'max:10'],
            'tax_rate'            => ['required', 'numeric', 'min:0', 'max:100'],
            'status'              => ['required', 'in:draft,sent,paid,overdue'],
            'notes'               => ['nullable', 'string'],
            'items'               => ['required', 'array', 'min:1'],
            'items.*.item_name'   => ['required', 'string', 'max:255'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.quantity'    => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price'  => ['required', 'numeric', 'min:0'],
            'payments'                       => ['nullable', 'array'],
            'payments.*.payment_method'      => ['required_with:payments', 'string', 'max:255'],
            'payments.*.transaction_number'  => ['nullable', 'string', 'max:255'],
            'payments.*.amount_paid'         => ['required_with:payments', 'numeric', 'min:0'],
            'payments.*.paid_at'             => ['nullable', 'date'],
        ]);

        DB::transaction(function () use ($invoice, $validated) {
            $invoice->update([
                'issue_date'     => $validated['issue_date'],
                'due_date'       => $validated['due_date'] ?? null,
                'client_name'    => $validated['client_name'],
                'client_address' => $validated['client_address'] ?? null,
                'client_email'   => $validated['client_email'] ?? null,
                'client_phone'   => $validated['client_phone'] ?? null,
                'currency'       => $validated['currency'],
                'tax_rate'       => $validated['tax_rate'],
                'status'         => $validated['status'],
                'notes'          => $validated['notes'] ?? null,
            ]);

            // Replace all items
            $invoice->items()->delete();
            foreach ($validated['items'] as $item) {
                $invoice->items()->create([
                    'item_name'   => $item['item_name'],
                    'description' => $item['description'] ?? null,
                    'quantity'    => $item['quantity'],
                    'unit_price'  => $item['unit_price'],
                ]);
            }

            // Replace all payments
            $invoice->payments()->delete();
            if (!empty($validated['payments'])) {
                foreach ($validated['payments'] as $payment) {
                    $invoice->payments()->create([
                        'payment_method'     => $payment['payment_method'],
                        'transaction_number' => $payment['transaction_number'] ?? null,
                        'amount_paid'        => $payment['amount_paid'],
                        'paid_at'            => $payment['paid_at'] ?? null,
                    ]);
                }
            }
        });

        return redirect()->route('invoices.show', $invoice)
            ->with('success', 'Invoice updated successfully.');
    }

    /**
     * Remove the specified invoice.
     * The sequence number is vacated; the next invoice on that date reuses it.
     */
    public function destroy(Invoice $invoice)
    {
        $this->authorizeInvoice($invoice);

        $invoice->delete();

        return redirect()->route('invoices.index')
            ->with('success', 'Invoice deleted successfully.');
    }

    /**
     * Ensure the authenticated user owns the invoice.
     */
    private function authorizeInvoice(Invoice $invoice): void
    {
        if ($invoice->user_id !== request()->user()->id) {
            abort(403);
        }
    }
}
