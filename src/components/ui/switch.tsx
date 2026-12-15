import * as Toggle from '@radix-ui/react-switch'

export function Switch({ label, checked, onChange }: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <Toggle.Root className="switch" aria-label={label} checked={checked} onCheckedChange={onChange}>
      <Toggle.Thumb />
    </Toggle.Root>
  )
}
