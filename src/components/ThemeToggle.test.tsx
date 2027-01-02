// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeToggle } from './ThemeToggle'
import { getStoredTheme, initializeTheme, setAppearance } from '../core/theme'

describe('shared appearance', () => {
  beforeEach(() => { localStorage.clear(); initializeTheme() })
  afterEach(() => { cleanup(); localStorage.clear(); initializeTheme() })

  it('defaults to light for a new visitor', () => {
    expect(getStoredTheme()).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    render(<ThemeToggle />)
    expect(screen.getByRole('button', { name: 'Switch to dark appearance' })).toBeTruthy()
  })

  it('synchronises all controls and persists across reloads', () => {
    render(<><ThemeToggle /><ThemeToggle /></>)
    fireEvent.click(screen.getAllByRole('button', { name: 'Switch to dark appearance' })[0])
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('lumina-appearance')).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(screen.getAllByRole('button', { name: 'Switch to light appearance' })).toHaveLength(2)
    act(() => initializeTheme())
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    fireEvent.click(screen.getAllByRole('button', { name: 'Switch to light appearance' })[1])
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(getStoredTheme()).toBe('light')
  })

  it('migrates the existing theme preference and rejects invalid values', () => {
    localStorage.setItem('theme', 'dark')
    initializeTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    localStorage.setItem('lumina-appearance', 'invalid')
    initializeTheme()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    setAppearance('light')
    expect(getStoredTheme()).toBe('light')
  })
})
