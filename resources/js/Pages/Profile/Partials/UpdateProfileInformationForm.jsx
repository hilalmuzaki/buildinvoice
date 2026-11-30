import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            username:         user.username ?? '',
            name:             user.name,
            email:            user.email,
            company_name:     user.company_name ?? '',
            company_address:  user.company_address ?? '',
            company_phone:    user.company_phone ?? '',
            company_website:  user.company_website ?? '',
            company_tax_id:   user.company_tax_id ?? '',
        });

    const submit = (e) => {
        e.preventDefault();

        patch(route('profile.update'));
    };

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-gray-900">
                    Profile Information
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                    Update your account's profile information, email address, and business details used on invoices.
                </p>
            </header>

            <form onSubmit={submit} className="mt-6 space-y-6">
                <div>
                    <InputLabel htmlFor="username" value="Username" />

                    <TextInput
                        id="username"
                        className="mt-1 block w-full"
                        value={data.username}
                        onChange={(e) => setData('username', e.target.value)}
                        required
                        autoComplete="username"
                    />

                    <InputError className="mt-2" message={errors.username} />
                </div>

                <div>
                    <InputLabel htmlFor="name" value="Name" />

                    <TextInput
                        id="name"
                        className="mt-1 block w-full"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoComplete="name"
                    />

                    <InputError className="mt-2" message={errors.name} />
                </div>

                <div>
                    <InputLabel htmlFor="email" value="Email" />

                    <TextInput
                        id="email"
                        type="email"
                        className="mt-1 block w-full"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="email"
                    />

                    <InputError className="mt-2" message={errors.email} />
                </div>

                {/* ── Business / Issuer Details ── */}
                <div className="border-t border-gray-200 pt-6">
                    <p className="text-sm font-semibold text-gray-700 mb-4">Business Details <span className="font-normal text-gray-500">(shown on invoices)</span></p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <InputLabel htmlFor="company_name" value="Company / Business Name" />
                            <TextInput
                                id="company_name"
                                className="mt-1 block w-full"
                                value={data.company_name}
                                onChange={e => setData('company_name', e.target.value)}
                                placeholder="Your Company Ltd."
                            />
                            <InputError className="mt-2" message={errors.company_name} />
                        </div>

                        <div>
                            <InputLabel htmlFor="company_phone" value="Business Phone" />
                            <TextInput
                                id="company_phone"
                                className="mt-1 block w-full"
                                value={data.company_phone}
                                onChange={e => setData('company_phone', e.target.value)}
                                placeholder="+1 234 567 8900"
                            />
                            <InputError className="mt-2" message={errors.company_phone} />
                        </div>

                        <div>
                            <InputLabel htmlFor="company_website" value="Website" />
                            <TextInput
                                id="company_website"
                                className="mt-1 block w-full"
                                value={data.company_website}
                                onChange={e => setData('company_website', e.target.value)}
                                placeholder="https://yourcompany.com"
                            />
                            <InputError className="mt-2" message={errors.company_website} />
                        </div>

                        <div>
                            <InputLabel htmlFor="company_tax_id" value="Tax ID / NPWP" />
                            <TextInput
                                id="company_tax_id"
                                className="mt-1 block w-full"
                                value={data.company_tax_id}
                                onChange={e => setData('company_tax_id', e.target.value)}
                                placeholder="12.345.678.9-012.000"
                            />
                            <InputError className="mt-2" message={errors.company_tax_id} />
                        </div>

                        <div className="sm:col-span-2">
                            <InputLabel htmlFor="company_address" value="Business Address" />
                            <textarea
                                id="company_address"
                                rows={3}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary text-sm"
                                value={data.company_address}
                                onChange={e => setData('company_address', e.target.value)}
                                placeholder="Street, City, State/Province, Country"
                            />
                            <InputError className="mt-2" message={errors.company_address} />
                        </div>
                    </div>
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div>
                        <p className="mt-2 text-sm text-gray-800">
                            Your email address is unverified.
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                            >
                                Click here to re-send the verification email.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-sm font-medium text-green-600">
                                A new verification link has been sent to your
                                email address.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <PrimaryButton disabled={processing}>Save</PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm text-gray-600">
                            Saved.
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
