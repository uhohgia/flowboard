// Regression tests for per-screen titles (SEO audit).
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthForm } from '../components/AuthForm'
import { Dashboard } from '../components/Dashboard'

describe('screen titles', () => {
  it.each([
    ['Sign in · FlowBoard', <AuthForm key="auth" />],
    ['My Boards · FlowBoard', <Dashboard key="dashboard" />],
  ])('sets "%s"', (title, screen) => {
    render(screen)
    expect(document.title).toBe(title)
  })
})
