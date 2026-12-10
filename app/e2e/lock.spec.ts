import { expect, test } from '@playwright/test'
import { expectNoSeriousViolation, makeTask, seedAgenda } from './agenda'

const NEW_PIN = '1357'
const TITLE = 'Préparer la rentrée des master'

// Code PIN: first start, recovery code, reload, wrong then right code, manual lock.
test('choisir un code PIN, le retrouver au rechargement, verrouiller', async ({ page }) => {
  await seedAgenda(page, {
    lock: null,
    settings: { startView: 'week' },
    tasks: [
      makeTask({
        id: '0b1f6a5e-0c53-4e0a-9a43-6f2b0a6d4001',
        title: TITLE,
        plannedDate: '2026-12-10',
      }),
    ],
  })
  await page.goto('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Choisissez un code PIN' }),
  ).toBeVisible()
  await expectNoSeriousViolation(page)
  await page.getByLabel('Code PIN (obligatoire)', { exact: true }).fill(NEW_PIN)
  await page.getByLabel('Confirmez le code PIN').fill(NEW_PIN)
  await page.getByRole('button', { name: 'Choisir ce code' }).click()

  await expect(page.getByText(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/)).toBeVisible()
  await expectNoSeriousViolation(page)
  await page.getByRole('button', { name: "J'ai noté le code" }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Planning' })).toBeVisible()
  await expect(page.getByRole('button', { name: TITLE, exact: true })).toBeVisible()

  // Reload: the agenda asks for the code; a wrong one is refused, the right one reopens it.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Agenda verrouillé' })).toBeVisible()
  await expect(page.getByLabel('Code PIN')).toHaveAttribute('inputmode', 'numeric')
  await expectNoSeriousViolation(page)
  await page.getByLabel('Code PIN').fill('0000')
  await page.getByRole('button', { name: 'Déverrouiller' }).click()
  await expect(page.getByRole('alert')).toHaveText('Ce code PIN ne correspond pas. Réessayez.')
  await page.getByLabel('Code PIN').fill(NEW_PIN)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Planning' })).toBeVisible()
  await expect(page.getByRole('button', { name: TITLE, exact: true })).toBeVisible()

  // « Verrouiller » in the sidebar locks at once.
  await page.getByRole('button', { name: 'Verrouiller' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Agenda verrouillé' })).toBeVisible()
  await expect(page.getByRole('button', { name: TITLE })).toHaveCount(0)
})
