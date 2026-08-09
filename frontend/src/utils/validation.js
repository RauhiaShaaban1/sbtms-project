/**
 * Shared validation rules, key-blockers and input class helpers
 * used across all forms in the SBTMS application.
 */

// ── Regexes ──────────────────────────────────────────────────────────────────

/** Only SUZA institutional emails are accepted */
export const SUZA_EMAIL_REGEX = /^[^\s@]+@suza\.ac\.tz$/i

/** Names / text-only fields (letters, spaces, hyphens, apostrophes, dots) */
export const TEXT_ONLY_REGEX = /^[a-zA-Z\s\-'.]+$/

// ── Validation rule objects (for react-hook-form) ────────────────────────────

export const validations = {
  /** SUZA institutional email */
  suzaEmail: {
    required: 'Email is required.',
    pattern: {
      value: SUZA_EMAIL_REGEX,
      message: 'Only SUZA email addresses (@suza.ac.tz) are allowed.',
    },
  },

  /** Text-only field (names) — no digits or special characters */
  textField: (label) => ({
    required: `${label} is required.`,
    pattern: {
      value: TEXT_ONLY_REGEX,
      message: 'Please enter valid text only (no numbers or special characters).',
    },
  }),

  /** Numeric field (budgets, amounts) */
  numberField: (label, min = 1) => ({
    required: `${label} is required.`,
    min: { value: min, message: `${label} must be greater than 0.` },
    validate: (v) =>
      /^\d+(\.\d+)?$/.test(String(v)) || 'Please enter numbers only.',
  }),
}

// ── Key-press blockers ────────────────────────────────────────────────────────

const NAVIGATION_KEYS = [
  'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End',
]

/** Call onKeyDown on numeric inputs — prevents letters / special chars */
export const blockNonNumeric = (e) => {
  if (NAVIGATION_KEYS.includes(e.key)) return
  if (e.ctrlKey || e.metaKey) return  // allow Ctrl+A/C/V/X
  if (e.key === '.') return            // allow decimal point
  if (!/^\d$/.test(e.key)) e.preventDefault()
}

/** Call onKeyDown on name inputs — prevents digits and most special chars */
export const blockNonText = (e) => {
  if (NAVIGATION_KEYS.includes(e.key) || e.key === ' ') return
  if (e.ctrlKey || e.metaKey) return
  if (!/^[a-zA-Z\-'.]$/.test(e.key)) e.preventDefault()
}

// ── Dynamic input class helper ────────────────────────────────────────────────

/**
 * Returns Tailwind classes for an `input-field` based on its validation state.
 * @param {object|undefined} error  – react-hook-form error object for the field
 * @param {boolean}          isDirty – whether the field has been touched/changed
 */
export const getInputCls = (error, isDirty) => {
  if (error)
    return 'input-field !border-red-500 focus:!ring-red-500/30 focus:!border-red-500'
  if (isDirty)
    return 'input-field !border-emerald-500 focus:!ring-emerald-500/30 focus:!border-emerald-500'
  return 'input-field'
}

/**
 * Same as getInputCls but for the auth-page (gradient background) inputs
 * which use a different base style.
 */
export const getAuthInputCls = (base, error, isDirty) => {
  if (error)
    return base.replace('border border-white/20', 'border-2 border-red-400')
      .replace('focus:ring-white/30', 'focus:ring-red-400/30')
      .replace('focus:border-white/40', 'focus:border-red-400')
  if (isDirty)
    return base.replace('border border-white/20', 'border-2 border-emerald-400')
      .replace('focus:ring-white/30', 'focus:ring-emerald-400/30')
      .replace('focus:border-white/40', 'focus:border-emerald-400')
  return base
}
