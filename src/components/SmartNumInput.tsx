import { useEffect, useState } from 'react';

interface SmartNumInputProps {
  value: number | null | undefined;
  placeholder?: string;
  decimal?: boolean;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  onCommit: (next: number | null) => void;
}

/**
 * iPhone-friendly numeric cell:
 * - Opens numeric/decimal keyboard on iOS without <input type="number"> cursor quirks.
 * - On focus, clears the visible text while showing the previous value as a subtle placeholder,
 *   so typing immediately replaces the value (zero backspacing, zero "185190" mistakes).
 * - If you tap away without typing anything, cleanly restores the previous value.
 */
export function SmartNumInput({
  value,
  placeholder = '0',
  decimal = false,
  className = 'set-cell-input',
  style,
  ariaLabel,
  onCommit,
}: SmartNumInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');
  const [stashed, setStashed] = useState<number | null>(null);
  const [edited, setEdited] = useState(false);

  const formattedValue = value !== null && value !== undefined ? String(value) : '';

  useEffect(() => {
    if (!focused) {
      setDraft(formattedValue);
    }
  }, [formattedValue, focused]);

  const handleFocus = () => {
    setFocused(true);
    setStashed(value ?? null);
    setDraft('');
    setEdited(false);
  };

  const handleChange = (raw: string) => {
    // Decimal keyboards in many locales type ',' instead of '.': treat it as the decimal point
    const cleaned = decimal
      ? raw.replace(/,/g, '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')
      : raw.replace(/[^0-9]/g, '');
    setDraft(cleaned);
    setEdited(true);
    if (cleaned === '' || cleaned === '.') {
      onCommit(null);
    } else {
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed)) {
        onCommit(parsed);
      }
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (!edited) {
      // User tapped in and left without typing -> restore original value
      onCommit(stashed);
      setDraft(stashed !== null && stashed !== undefined ? String(stashed) : '');
    } else if (draft === '' || draft === '.') {
      onCommit(null);
      setDraft('');
    }
  };

  return (
    <input
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      pattern={decimal ? '[0-9]*[.,]?[0-9]*' : '[0-9]*'}
      className={className}
      style={style}
      aria-label={ariaLabel}
      placeholder={focused && stashed !== null ? String(stashed) : placeholder}
      value={focused ? draft : formattedValue}
      onFocus={handleFocus}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
    />
  );
}
