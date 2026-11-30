<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        $this->configureRateLimiting();
    }

    /**
     * Configure the rate limiters for the application.
     *
     * Tuned for VPS: 2 vCPU • 2 GB RAM • 40 GB Storage
     */
    protected function configureRateLimiting(): void
    {
        // ─── Email routes: max 2 requests per minute ───
        // For all routes that involve sending emails
        // (forgot-password, email verification, etc.)
        RateLimiter::for('email', function (Request $request) {
            return Limit::perMinute(2)
                ->by($request->user()?->id ?: $request->ip())
                ->response(function () {
                    abort(429, 'Too many email requests. Please try again in 1 minute.');
                });
        });

        // ─── Auth routes: max 5 requests per minute ───
        // Login, register, reset password — brute-force protection
        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(5)
                ->by($request->ip())
                ->response(function () {
                    abort(429, 'Too many attempts. Please try again in 1 minute.');
                });
        });

        // ─── Global/API: max 60 requests per minute ───
        // Standar industri untuk VPS kecil
        RateLimiter::for('global', function (Request $request) {
            return Limit::perMinute(60)
                ->by($request->user()?->id ?: $request->ip());
        });
    }
}
