<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InvoiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_view_update_and_delete_invoice(): void
    {
        $user = User::factory()->create();

        // Create page
        $this->actingAs($user)
            ->get(route('invoices.create'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Invoice/Create')
                ->has('defaultIssueDate')
                ->has('suggestedNumber')
            );

        // Store invoice with items and payment
        $createResponse = $this->actingAs($user)->post(route('invoices.store'), [
            'issue_date'     => '2026-11-30',
            'due_date'       => '2026-12-15',
            'client_name'    => 'Acme Corp',
            'client_email'   => 'billing@acme.test',
            'client_phone'   => '08123456789',
            'client_address' => 'Jakarta',
            'currency'       => 'USD',
            'tax_rate'       => 10,
            'status'         => 'sent',
            'notes'          => 'Net 15',
            'items'          => [
                [
                    'item_name'   => 'Web Development',
                    'description' => 'Phase 1',
                    'quantity'    => 2,
                    'unit_price'  => 500,
                ],
            ],
            'payments'       => [
                [
                    'payment_method'     => 'Bank Transfer',
                    'transaction_number' => 'TXN-001',
                    'amount_paid'        => 300,
                    'paid_at'            => '2026-11-30 10:00:00',
                ],
            ],
        ]);

        $invoice = Invoice::firstOrFail();
        $createResponse->assertRedirect(route('invoices.show', $invoice));
        $createResponse->assertSessionHas('success', 'Invoice created successfully.');

        $this->assertSame('INV-261130-1', $invoice->invoice_number);
        $this->assertEquals(1000.0, $invoice->subtotal);
        $this->assertEquals(100.0, $invoice->tax_amount);
        $this->assertEquals(1100.0, $invoice->total);
        $this->assertEquals(300.0, $invoice->total_paid);
        $this->assertEquals(800.0, $invoice->balance_due);

        // Show page
        $this->actingAs($user)
            ->get(route('invoices.show', $invoice))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Invoice/Show')
                ->where('invoice.invoice_number', 'INV-261130-1')
                ->where('invoice.issue_date', '2026-11-30')
                ->where('invoice.due_date', '2026-12-15')
                ->has('invoice.items', 1)
                ->has('invoice.payments', 1)
            );

        // Edit page serializes dates as Y-m-d for <input type="date">
        $this->actingAs($user)
            ->get(route('invoices.edit', $invoice))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Invoice/Edit')
                ->where('invoice.issue_date', '2026-11-30')
                ->where('invoice.due_date', '2026-12-15')
            );

        // Update invoice (replace items and clear payments)
        $updateResponse = $this->actingAs($user)->put(route('invoices.update', $invoice), [
            'issue_date'     => '2026-11-30',
            'due_date'       => '2026-12-20',
            'client_name'    => 'Acme Updated',
            'client_email'   => 'ap@acme.test',
            'currency'       => 'IDR',
            'tax_rate'       => 11,
            'status'         => 'paid',
            'notes'          => 'Paid in full',
            'items'          => [
                [
                    'item_name'   => 'Consulting',
                    'description' => 'Retainer',
                    'quantity'    => 1,
                    'unit_price'  => 2000,
                ],
                [
                    'item_name'   => 'Support',
                    'description' => null,
                    'quantity'    => 2,
                    'unit_price'  => 250,
                ],
            ],
            'payments'       => [],
        ]);

        $updateResponse->assertRedirect(route('invoices.show', $invoice));
        $updateResponse->assertSessionHas('success', 'Invoice updated successfully.');

        $invoice->refresh();
        $this->assertSame('Acme Updated', $invoice->client_name);
        $this->assertSame('paid', $invoice->status);
        $this->assertCount(2, $invoice->items);
        $this->assertCount(0, $invoice->payments);

        // Index page with search and status filters
        $this->actingAs($user)
            ->get(route('invoices.index', ['search' => 'Acme Updated', 'status' => 'paid']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Invoice/Index')
                ->has('invoices.data', 1)
                ->where('invoices.data.0.issue_date', '2026-11-30')
            );

        // Delete invoice cascades items and payments and vacates sequence number
        $deleteResponse = $this->actingAs($user)->delete(route('invoices.destroy', $invoice));
        $deleteResponse->assertRedirect(route('invoices.index'));
        $deleteResponse->assertSessionHas('success', 'Invoice deleted successfully.');

        $this->assertDatabaseMissing('invoices', ['id' => $invoice->id]);
        $this->assertDatabaseCount('invoice_items', 0);
        $this->assertDatabaseCount('invoice_payments', 0);

        // Sequence number is reused on next invoice for the same date
        $this->actingAs($user)->post(route('invoices.store'), [
            'issue_date'  => '2026-11-30',
            'client_name' => 'Beta LLC',
            'currency'    => 'USD',
            'tax_rate'    => 0,
            'status'      => 'draft',
            'items'       => [
                ['item_name' => 'Setup', 'quantity' => 1, 'unit_price' => 100],
            ],
        ])->assertRedirect();

        $this->assertDatabaseHas('invoices', [
            'invoice_number' => 'INV-261130-1',
            'client_name'    => 'Beta LLC',
        ]);
    }

    public function test_user_cannot_access_or_modify_another_users_invoice(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $this->actingAs($owner)->post(route('invoices.store'), [
            'issue_date'  => '2026-11-30',
            'client_name' => 'Owner Client',
            'currency'    => 'USD',
            'tax_rate'    => 0,
            'status'      => 'draft',
            'items'       => [
                ['item_name' => 'Service', 'quantity' => 1, 'unit_price' => 100],
            ],
        ]);

        $invoice = Invoice::firstOrFail();

        $this->actingAs($other)->get(route('invoices.show', $invoice))->assertForbidden();
        $this->actingAs($other)->get(route('invoices.edit', $invoice))->assertForbidden();
        $this->actingAs($other)->put(route('invoices.update', $invoice), [
            'issue_date'  => '2026-11-30',
            'client_name' => 'Hijacked',
            'currency'    => 'USD',
            'tax_rate'    => 0,
            'status'      => 'draft',
            'items'       => [
                ['item_name' => 'Service', 'quantity' => 1, 'unit_price' => 100],
            ],
        ])->assertForbidden();
        $this->actingAs($other)->delete(route('invoices.destroy', $invoice))->assertForbidden();

        $this->assertDatabaseHas('invoices', ['id' => $invoice->id, 'client_name' => 'Owner Client']);
    }

    public function test_end_to_end_register_profile_edit_login_and_invoice_flow(): void
    {
        // Register with username
        $this->post('/register', [
            'username'              => 'hilal_dev',
            'name'                  => 'Hilal',
            'email'                 => 'hilal@example.test',
            'password'              => 'password123',
            'password_confirmation' => 'password123',
        ])->assertRedirect(route('invoices.index', absolute: false));

        // Edit profile including username and business details
        $this->patch('/profile', [
            'username'        => 'hilal_studio',
            'name'            => 'Hilal Muzaki',
            'email'           => 'hilal@example.test',
            'company_name'    => 'Hilal Studio',
            'company_address' => 'Bandung',
        ])->assertRedirect('/profile');

        // Logout
        $this->post('/logout')->assertRedirect('/');
        $this->assertGuest();

        // Login with updated username via user_id
        $this->post('/login', [
            'user_id'  => 'hilal_studio',
            'password' => 'password123',
        ])->assertRedirect(route('invoices.index', absolute: false));

        $this->assertAuthenticated();
        $user = User::where('username', 'hilal_studio')->firstOrFail();

        // Create invoice and verify issuer details on show page
        $this->post(route('invoices.store'), [
            'issue_date'  => '2026-11-30',
            'client_name' => 'Client A',
            'currency'    => 'USD',
            'tax_rate'    => 0,
            'status'      => 'draft',
            'items'       => [
                ['item_name' => 'Design', 'quantity' => 1, 'unit_price' => 250],
            ],
        ]);

        $invoice = Invoice::where('user_id', $user->id)->firstOrFail();

        $this->get(route('invoices.show', $invoice))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('invoice.user.company_name', 'Hilal Studio')
                ->where('invoice.user.username', 'hilal_studio')
            );

        // Delete user cascades invoices
        $this->delete('/profile', ['password' => 'password123'])
            ->assertRedirect('/');

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('invoices', ['id' => $invoice->id]);
    }
}
