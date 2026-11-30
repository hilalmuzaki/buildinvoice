/**
 * Numeric formatting utilities for buildinvoice.
 *
 * Rules:
 *   - Thousands separator : . (dot)
 *   - Decimal separator   : , (comma)
 *   - Money fields        : always 2 decimal places on blur/display  → 1.500.000,00
 *   - Quantity fields     : up to 2 decimal places, strip trailing   → 1.500 or 1.500,37
 *
 * All helpers convert the display string ↔ JS float for form state.
 */

// ─── Parsing ────────────────────────────────────────────────────────────────

/**
 * Parse a formatted display string "1.500.000,75" → 1500000.75
 */
export function parseFormatted(str) {
    if (str === '' || str == null) return '';
    // Remove all dots, replace comma with dot
    const normalised = String(str).replace(/\./g, '').replace(',', '.');
    const val = parseFloat(normalised);
    return isNaN(val) ? '' : val;
}

// ─── Formatting helpers ──────────────────────────────────────────────────────

/**
 * Format a plain JS number to id-ID thousands/decimal style.
 * @param {number|string} value
 * @param {number} minDec  minimum decimal digits
 * @param {number} maxDec  maximum decimal digits
 */
function fmt(value, minDec, maxDec) {
    if (value === '' || value == null) return '';
    let n;
    if (typeof value === 'number') {
        n = value;
    } else {
        const s = String(value).trim();
        n = (s.includes(',') || (s.match(/\./g) || []).length > 1)
            ? parseFloat(s.replace(/\./g, '').replace(',', '.'))
            : parseFloat(s);
    }
    if (isNaN(n)) return '';
    return new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: minDec,
        maximumFractionDigits: maxDec,
    }).format(n);
}

/**
 * Money display: always 2 decimal places.  1500000 → "1.500.000,00"
 */
export function fmtMoney(value) {
    return fmt(value, 2, 2);
}

/**
 * Quantity display: up to 2 decimal places, no trailing zeros.
 * 1500 → "1.500"  |  1500.37 → "1.500,37"  |  1.5 → "1,5"
 */
export function fmtQty(value) {
    return fmt(value, 0, 2);
}

/**
 * Currency display (e.g. on Index/Show pages): "USD 1.500.000,00"
 */
export function fmtCurrency(value, currency) {
    const n = parseFloat(value) || 0;
    // Build parts ourselves so format is always "CURRENCY 000.000,00"
    const formatted = new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(n);
    return `${currency || 'USD'}\u00a0${formatted}`; // non-breaking space
}

// ─── Real-time input helpers ─────────────────────────────────────────────────

/**
 * Sanitise a keypress string to only digits + at most one comma.
 * Used as `onChange` pre-processor before the cursor reaches the formatter.
 *
 * Returns the cleaned raw string (no thousands dots yet).
 */
function stripDots(str) {
    return str.replace(/\./g, '');
}

/**
 * Apply thousands-dot formatting to the integer part of a raw string
 * like "1500000" or "1500000,75".
 *
 * @param {string} raw   - string without existing thousands dots
 * @param {number} maxDec
 */
function applyThousands(raw, maxDec) {
    if (!raw) return '';
    // Split on comma
    const [intPart, decPart] = raw.split(',');
    // Strip leading zeros when followed by another digit (e.g. "05" -> "5", "00" -> "0")
    const cleanInt = intPart.replace(/^0+(?=\d)/, '');
    const intFormatted = cleanInt.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (decPart !== undefined) {
        return intFormatted + ',' + decPart.slice(0, maxDec);
    }
    return intFormatted;
}

/**
 * Handle onChange for a formatted numeric input.
 *
 * @param {string}   inputValue  - e.target.value as the user sees it
 * @param {function} setDisplay  - setter for the display string in component state
 * @param {function} setNumeric  - setter for the numeric value in Inertia form state
 * @param {number}   maxDec      - 2 for money/tax, 2 for qty
 */
export function handleNumericChange(inputValue, setDisplay, setNumeric, maxDec = 2) {
    // Strip all thousands dots first
    let raw = stripDots(inputValue);
    // Allow only digits and at most one comma
    raw = raw.replace(/[^0-9,]/g, '');
    const commaIdx = raw.indexOf(',');
    if (commaIdx !== -1) {
        // keep only first comma, strip any subsequent commas
        raw = raw.slice(0, commaIdx + 1) + raw.slice(commaIdx + 1).replace(/,/g, '');
        // cap decimals while typing (allow partial input up to maxDec)
        const dec = raw.slice(commaIdx + 1);
        raw = raw.slice(0, commaIdx + 1) + dec.slice(0, maxDec);
    }
    // Re-apply thousands dots
    const display = applyThousands(raw, maxDec);
    setDisplay(display);
    // Derive numeric value
    const numeric = parseFloat(raw.replace(',', '.'));
    setNumeric(isNaN(numeric) ? '' : numeric);
}

/**
 * Handle onBlur for a money input: pad to 2 decimal places (defaults empty to 0,00).
 */
export function handleMoneyBlur(displayValue, setDisplay, setNumeric) {
    const raw = stripDots(displayValue).replace(',', '.');
    const n = parseFloat(raw);
    if (isNaN(n)) {
        setDisplay(fmtMoney(0));
        setNumeric(0);
        return;
    }
    setDisplay(fmtMoney(n));
    setNumeric(n);
}

/**
 * Handle onBlur for a quantity input: strip trailing zeros but keep up to 2 dp.
 */
export function handleQtyBlur(displayValue, setDisplay, setNumeric) {
    const raw = stripDots(displayValue).replace(',', '.');
    const n = parseFloat(raw);
    if (isNaN(n)) {
        setDisplay('');
        setNumeric('');
        return;
    }
    setDisplay(fmtQty(n));
    setNumeric(n);
}
