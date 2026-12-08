// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { NewsletterForm } from '../../src/Customer'

afterEach(cleanup)

it('requires newsletter consent before accepting the demonstration form', async () => {
  const user = userEvent.setup()
  render(<NewsletterForm />)
  await user.type(screen.getByLabelText('Email address'), 'reader@example.com')
  await user.click(screen.getByRole('button', { name: 'Subscribe' }))
  expect(await screen.findByText('Give consent to receive VÉLOR correspondence.')).toBeVisible()
  await user.click(screen.getByRole('checkbox'))
  await user.click(screen.getByRole('button', { name: 'Subscribe' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Email subscriptions are disabled')
  expect(screen.getByLabelText('Email address')).toHaveValue('')
})
