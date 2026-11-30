/**
 * NumericInput – a controlled <TextInput> that shows a formatted number
 * (thousands-dot, decimal-comma) while keeping a plain JS number in Inertia form state.
 *
 * Props:
 *   value       {number|string}  – numeric value from Inertia form state
 *   onChange    {function(number|string)} – called with the parsed numeric value
 *   type        'money' | 'qty'  – 'money' always shows 2 dp; 'qty' shows 0-2 dp
 *   placeholder {string}
 *   className   {string}
 *   required    {bool}
 *   id / name / autoComplete / ...rest forwarded to TextInput
 */
import TextInput from '@/Components/TextInput';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fmtMoney, fmtQty, handleMoneyBlur, handleNumericChange, handleQtyBlur, parseFormatted } from '@/utils/numericFormat';

export default function NumericInput({ value, onChange, type = 'money', className = '', ...rest }) {
    const maxDec = 2; // always 2 for both types; blur handler strips trailing zeros for qty

    const formatExternal = (val) => {
        if (val === '' || val == null) return '';
        const n = Number(val);
        if (isNaN(n)) return '';
        return type === 'money' ? fmtMoney(n) : fmtQty(n);
    };

    const normalizeValue = (val) => (val === '' || val == null ? '' : Number(val));

    // Initialise display from prop on mount
    const [display, setDisplay] = useState(() => formatExternal(value));
    const prevExternalValue = useRef(normalizeValue(value));
    const isFocusedRef = useRef(false);
    const selectOnMouseUpRef = useRef(false);
    const inputElRef = useRef(null);
    const pendingCursorRef = useRef(null);

    function emitChange(nextVal) {
        prevExternalValue.current = nextVal;
        onChange(nextVal);
    }

    useEffect(() => {
        // Only sync from outside when not actively typing and value changed externally
        // (e.g. form reset, item removal/reorder, or server-side fill).
        const v = normalizeValue(value);
        if (!isFocusedRef.current && v !== prevExternalValue.current) {
            prevExternalValue.current = v;
            setDisplay(formatExternal(value));
        }
    }, [value, type]);

    useLayoutEffect(() => {
        if (pendingCursorRef.current !== null && inputElRef.current && isFocusedRef.current) {
            const targetSigCount = pendingCursorRef.current;
            pendingCursorRef.current = null;
            let sigSeen = 0;
            let pos = 0;
            while (pos < display.length && sigSeen < targetSigCount) {
                if (/[0-9,]/.test(display[pos])) {
                    sigSeen++;
                }
                pos++;
            }
            inputElRef.current.setSelectionRange(pos, pos);
        }
    }, [display]);

    function onMouseDown(e) {
        if (document.activeElement !== e.currentTarget) {
            selectOnMouseUpRef.current = true;
        }
    }

    function onFocus(e) {
        isFocusedRef.current = true;
        inputElRef.current = e.target;
        const parsed = parseFormatted(display);
        if (parsed === 0) {
            // Clear default "0,00" / "0" so user can type immediately without deleting
            selectOnMouseUpRef.current = false;
            setDisplay('');
        } else if (display !== '') {
            // Auto-select existing non-zero value so typing replaces it immediately
            e.target.select();
        }
    }

    function onMouseUp(e) {
        if (selectOnMouseUpRef.current) {
            selectOnMouseUpRef.current = false;
            e.preventDefault();
        }
    }

    function onInputChange(e) {
        inputElRef.current = e.target;
        selectOnMouseUpRef.current = false;
        const rawVal = e.target.value;
        const selStart = e.target.selectionStart ?? rawVal.length;
        const beforeCursor = rawVal.slice(0, selStart);
        pendingCursorRef.current = (beforeCursor.match(/[0-9,]/g) || []).length;

        handleNumericChange(
            rawVal,
            setDisplay,
            emitChange,
            maxDec,
        );
    }

    function onBlur() {
        isFocusedRef.current = false;
        selectOnMouseUpRef.current = false;
        if (type === 'money') {
            handleMoneyBlur(display, setDisplay, emitChange);
        } else {
            handleQtyBlur(display, setDisplay, emitChange);
        }
    }

    return (
        <TextInput
            {...rest}
            type="text"
            inputMode="decimal"
            value={display}
            onMouseDown={onMouseDown}
            onFocus={onFocus}
            onMouseUp={onMouseUp}
            onChange={onInputChange}
            onBlur={onBlur}
            className={className}
        />
    );
}
