import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  title: string
  description?: string
  artwork?: string
  close?: () => void
  children: ReactNode
}

export function Panel({ title, description, artwork, close, children }: Props) {
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) close?.() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim">
          <Dialog.Content className="panel" aria-describedby={undefined}
            onOpenAutoFocus={event => {
              event.preventDefault()
              document.querySelector<HTMLElement>('[role=dialog] h2')?.focus()
            }}>
            <div className="panel-head">
              {artwork && <img src={artwork} alt="" />}
              <Dialog.Title tabIndex={-1}>{title}</Dialog.Title>
              {close && (
                <Dialog.Close className="icon" aria-label="Close">
                  <X size={22} />
                </Dialog.Close>
              )}
            </div>
            {description && <p>{description}</p>}
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
