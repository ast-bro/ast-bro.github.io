type VersionPickerProps = {
  currentVersion: string
}

const VERSIONS = [
  { value: 'v4.10.0', label: 'v4.10.0 (latest)' },
  { value: 'v4.9.0', label: 'v4.9.0' },
  { value: 'v4.8.0', label: 'v4.8.0' },
  { value: 'v4.7.2', label: 'v4.7.2' },
  { value: 'v4.6.0', label: 'v4.6.0' },
  { value: 'v4.5.0', label: 'v4.5.0' },
  { value: 'v4.4.0', label: 'v4.4.0' },
  { value: 'v4.3.0', label: 'v4.3.0' },
  { value: 'v4.2.0', label: 'v4.2.0' },
  { value: 'v4.1.0', label: 'v4.1.0' },
  { value: 'v4.0.0', label: 'v4.0.0' },
  { value: 'v3.0.0', label: 'v3.0.0' },
  { value: 'v2.4.0', label: 'v2.4.0' },
  { value: 'v2.3.0', label: 'v2.3.0' },
]

export function VersionPicker({ currentVersion }: VersionPickerProps) {
  // Normalize display value
  const matched = VERSIONS.find(
    (v) => v.value === currentVersion || v.value.startsWith(currentVersion)
  )
  const selectedValue = matched ? matched.value : 'v4.10.0'

  return (
    <div className="version-picker" title="Switch deck version">
      <span className="version-picker__dot" aria-hidden="true" />
      <label htmlFor="version-select" className="sr-only">
        Version
      </label>
      <select
        id="version-select"
        value={selectedValue}
        onChange={(e) => {
          const val = e.target.value
          if (val === 'v4.10.0') {
            window.location.hash = ''
          } else {
            window.location.hash = val
          }
        }}
        className="version-picker__select"
      >
        {VERSIONS.map((v) => (
          <option key={v.value} value={v.value}>
            {v.label}
          </option>
        ))}
      </select>
    </div>
  )
}
