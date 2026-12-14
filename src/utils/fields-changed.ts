// Compare only editable fields. Clearing an optional text field restores an empty value.
export function fieldsChanged(initial: object, current: object) {
  return Object.entries(current).some(([name, value]) => {
    const before = (initial as Record<string, unknown>)[name]
    if (Array.isArray(before) && Array.isArray(value)) {
      return before.length !== value.length || before.some((item, index) => item !== value[index])
    }
    return (before ?? '') !== (value ?? '')
  })
}
