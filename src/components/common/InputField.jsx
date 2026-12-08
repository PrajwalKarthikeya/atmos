import { useId } from 'react';
import { X } from 'lucide-react';
import './InputField.css';

/**
 * Accessible text/search input primitive with icon, clear button, and error/helper text.
 * @param {object} props
 * @param {string} [props.label]
 * @param {boolean} [props.hideLabel=false]
 * @param {string} [props.value]
 * @param {function} [props.onChange]
 * @param {function} [props.onClear]
 * @param {string} [props.helperText]
 * @param {string} [props.error]
 * @param {import('react').ReactNode} [props.leftIcon]
 */
export default function InputField({
  label,
  hideLabel = false,
  value = '',
  onChange,
  onClear,
  helperText = '',
  error = '',
  leftIcon = null,
  className = '',
  id: providedId,
  ...props
}) {
  // useId generates a stable, unique DOM id for accessibility associations
  const generatedId = useId();
  const inputId = providedId || generatedId;
  const feedbackId = `${inputId}-feedback`;
  const hasFeedback = Boolean(error || helperText);

  return (
    <div className={`atmos-field ${error ? 'atmos-field--error' : ''} ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className={hideLabel ? 'sr-only' : 'atmos-field__label'}
        >
          {label}
        </label>
      )}

      <div className="atmos-field__control">
        {leftIcon && (
          <span className="atmos-field__icon" aria-hidden="true">
            {leftIcon}
          </span>
        )}

        <input
          id={inputId}
          value={value}
          onChange={onChange}
          className="atmos-field__input"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={hasFeedback ? feedbackId : undefined}
          {...props}
        />

        {onClear && value && (
          <button
            type="button"
            className="atmos-field__clear"
            onClick={onClear}
            aria-label="Clear input"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {hasFeedback && (
        <p id={feedbackId} className="atmos-field__feedback">
          {error || helperText}
        </p>
      )}
    </div>
  );
}
