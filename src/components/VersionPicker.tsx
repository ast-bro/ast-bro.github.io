import { LATEST, VERSIONS } from '../versions'

type VersionPickerProps = {
  currentVersion: string
}

export function VersionPicker({ currentVersion }: VersionPickerProps) {
  // Normalize display value
  const matched = VERSIONS.find(
    (v) => v === currentVersion || v.startsWith(currentVersion)
  )

  return (
    <div className="version-picker" title="Switch deck version">
      <span className="version-picker__dot" aria-hidden="true" />
      <label htmlFor="version-select" className="sr-only">
        Version
      </label>
      <select
        id="version-select"
        value={matched ?? LATEST}
        onChange={(e) => {
          const val = e.target.value
          window.location.hash = val === LATEST ? '' : val
        }}
        className="version-picker__select"
      >
        {VERSIONS.map((v) => (
          <option key={v} value={v}>
            {v === LATEST ? `${v} (latest)` : v}
          </option>
        ))}
      </select>
    </div>
  )
}
