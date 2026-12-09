import React, { useState, useEffect, useRef } from 'react';

interface NumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  allowDecimal?: boolean;
  /** Value applied on blur if the user leaves the field completely empty */
  fallbackOnBlur?: number;
}

/**
 * Rock-solid numeric input that lets the user clear the field completely with Backspace
 * and type any number (e.g. delete "1" and type "5" without getting "15" or "05").
 */
export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onValueChange,
  min = 0,
  max,
  allowDecimal = false,
  fallbackOnBlur,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [text, setText] = useState<string>(String(value));
  const isFocusedRef = useRef<boolean>(false);

  // Sync external updates (e.g., clicking preset buttons or reopening modal)
  useEffect(() => {
    if (!isFocusedRef.current) {
      setText(Number.isFinite(value) ? String(value) : '');
    } else {
      // If an external button changed `value` while focused (or text parses differently only when externally set)
      const parsed = text === '' ? NaN : Number(text);
      if (Number.isFinite(value) && text !== '' && parsed !== value) {
        setText(String(value));
      }
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;

    // Filter allowed characters
    if (allowDecimal) {
      raw = raw.replace(/[^0-9.]/g, '');
      const parts = raw.split('.');
      if (parts.length > 2) {
        raw = `${parts[0]}.${parts.slice(1).join('')}`;
      }
    } else {
      raw = raw.replace(/[^0-9]/g, '');
    }

    // Strip redundant leading zeros (e.g. "05" -> "5"), keeping single "0" or "0."
    if (raw.length > 1 && raw.startsWith('0') && !raw.startsWith('0.')) {
      raw = raw.replace(/^0+/, '') || '0';
    }

    setText(raw);

    if (raw === '' || raw === '.') {
      // Allow empty input freely while editing; don't snap back to 1!
      return;
    }

    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      const clamped = max !== undefined && parsed > max ? max : parsed;
      onValueChange(clamped);
    }
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    isFocusedRef.current = true;
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    isFocusedRef.current = false;
    let finalVal: number;
    if (text.trim() === '' || text === '.') {
      finalVal = fallbackOnBlur !== undefined ? fallbackOnBlur : min;
    } else {
      finalVal = Number(text);
      if (Number.isNaN(finalVal)) {
        finalVal = fallbackOnBlur !== undefined ? fallbackOnBlur : min;
      }
    }

    if (min !== undefined && finalVal < min) finalVal = min;
    if (max !== undefined && finalVal > max) finalVal = max;

    setText(String(finalVal));
    if (finalVal !== value) {
      onValueChange(finalVal);
    }
    onBlur?.(e);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      value={text}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
};
