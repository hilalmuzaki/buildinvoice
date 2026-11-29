export default function ApplicationLogo({ className, ...props }) {
    return (
        <img
            {...props}
            src="/images/platform-logo.png"
            title="Build Invoice"
            alt="Build Invoice"
            className={className}
        />
    );
}
