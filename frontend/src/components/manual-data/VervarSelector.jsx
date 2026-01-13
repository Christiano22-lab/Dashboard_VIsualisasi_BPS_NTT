export default function VervarSelector({ indikator, value, onChange }) {
  if (!indikator?.has_vervar || !indikator?.vervar_config) {
    return null
  }

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Vervar <span className="text-red-500">*</span>
      </label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        required
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bps-primary focus:border-transparent"
      >
        <option value="">Pilih Vervar</option>
        {indikator.vervar_config.map((vervar) => (
          <option key={vervar.id} value={vervar.id}>
            {vervar.label}
          </option>
        ))}
      </select>
    </div>
  )
}
