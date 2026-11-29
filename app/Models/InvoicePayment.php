<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InvoicePayment extends Model
{
    protected $fillable = [
        'invoice_id',
        'payment_method',
        'transaction_number',
        'amount_paid',
        'paid_at',
    ];

    protected $casts = [
        'amount_paid' => 'float',
        'paid_at'     => 'datetime',
    ];

    public function invoice()
    {
        return $this->belongsTo(Invoice::class);
    }
}
