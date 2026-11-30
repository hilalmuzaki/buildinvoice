<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class Invoice extends Model
{
    protected $fillable = [
        'user_id',
        'invoice_number',
        'issue_date',
        'due_date',
        'client_name',
        'client_address',
        'client_email',
        'client_phone',
        'currency',
        'tax_rate',
        'status',
        'notes',
    ];

    protected $casts = [
        'issue_date' => 'date:Y-m-d',
        'due_date'   => 'date:Y-m-d',
        'tax_rate'   => 'float',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function payments()
    {
        return $this->hasMany(InvoicePayment::class);
    }

    /**
     * Calculate subtotal (sum of all item amounts).
     */
    public function getSubtotalAttribute(): float
    {
        return $this->items->sum(fn($item) => $item->quantity * $item->unit_price);
    }

    /**
     * Calculate tax amount.
     */
    public function getTaxAmountAttribute(): float
    {
        return round($this->subtotal * ($this->tax_rate / 100), 2);
    }

    /**
     * Calculate grand total (subtotal + tax).
     */
    public function getTotalAttribute(): float
    {
        return round($this->subtotal + $this->tax_amount, 2);
    }

    /**
     * Calculate total amount already paid.
     */
    public function getTotalPaidAttribute(): float
    {
        return $this->payments->sum('amount_paid');
    }

    /**
     * Calculate remaining balance.
     */
    public function getBalanceDueAttribute(): float
    {
        return round($this->total - $this->total_paid, 2);
    }

    /**
     * Generate a new invoice number for the given date.
     * Format: INV-YYMMDD-N (e.g. INV-261129-1)
     * Rule: when an invoice is deleted, its number is vacated;
     *       the next invoice reuses the smallest available sequence number.
     */
    public static function generateNumber(Carbon $date): string
    {
        $prefix = 'INV-' . $date->format('ymd') . '-';

        // Get all existing sequence numbers for this date prefix
        $existing = self::where('invoice_number', 'like', $prefix . '%')
            ->pluck('invoice_number')
            ->map(fn($n) => (int) substr($n, strlen($prefix)))
            ->filter(fn($n) => $n > 0)
            ->unique()
            ->sort()
            ->values()
            ->toArray();

        // Find the smallest positive integer not in the existing set
        $seq = 1;
        foreach ($existing as $used) {
            if ($used === $seq) {
                $seq++;
            } else {
                break;
            }
        }

        return $prefix . $seq;
    }
}
