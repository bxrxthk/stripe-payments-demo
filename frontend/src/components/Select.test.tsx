import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Select } from './Select'

const OPTIONS = [
  { value: 'a', label: 'Customer asked' },
  { value: 'b', label: 'Charged twice' },
  { value: 'c', label: 'Fraud' },
] as const

function Harness() {
  const [v, setV] = useState<'a' | 'b' | 'c'>('a')
  return <Select label="Reason" value={v} options={[...OPTIONS]} onChange={setV} />
}

describe('Select', () => {
  it('opens with the keyboard, moves with arrows and picks with Enter', () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: /reason/i })
    expect(trigger).toHaveTextContent('Customer asked')
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    const list = screen.getByRole('listbox')
    fireEvent.keyDown(list, { key: 'ArrowDown' })
    fireEvent.keyDown(list, { key: 'Enter' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveTextContent('Charged twice')
    expect(trigger).toHaveFocus()
  })

  it('closes on Escape without changing the value', () => {
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: /reason/i })
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('option', { name: 'Fraud' }))
    expect(trigger).toHaveTextContent('Fraud')
    fireEvent.click(trigger)
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(trigger).toHaveTextContent('Fraud')
  })
})
