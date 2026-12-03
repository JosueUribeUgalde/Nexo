import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

interface PasswordInputProps {
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  minLength?: number
}

function PasswordInput({ value, onChange, autoComplete, minLength }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="password-field">
      <input autoComplete={autoComplete} minLength={minLength} onChange={(event) => onChange(event.target.value)} required type={visible ? 'text' : 'password'} value={value} />
      <button aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVisible((current) => !current)} type="button">
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </span>
  )
}

export default PasswordInput
