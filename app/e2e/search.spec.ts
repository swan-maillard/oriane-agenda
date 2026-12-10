import { expect, test } from '@playwright/test'
import { expectNoSeriousViolation, makeTask, openAgenda, openCard } from './agenda'

const URGENT = 'Relancer le rectorat'
const MODERATE = 'Vérifier les salles'

// Search, filters and the month view: a comment word is found live without accents, clearing
// returns, filters narrow Planning and its month.
test('chercher, filtrer, retrouver ses tâches dans le mois', async ({ page }) => {
  await openAgenda(page, '/', {
    settings: { startView: 'week' },
    tasks: [
      makeTask({
        id: '0b1f6a5e-0c53-4e0a-9a43-6f2b0a6d5001',
        title: URGENT,
        priority: 'urgent',
        plannedDate: '2026-12-10',
      }),
      makeTask({
        id: '0b1f6a5e-0c53-4e0a-9a43-6f2b0a6d5002',
        title: MODERATE,
        plannedDate: '2026-12-10',
        slot: 'afternoon',
      }),
    ],
  })

  // A comment added in the sheet is searchable, accents and case ignored.
  await openCard(page, URGENT)
  const sheet = page.getByRole('dialog', { name: 'Fiche de la tâche' })
  await sheet.getByRole('button', { name: 'Commentaires' }).click()
  await sheet.getByLabel('Nouveau commentaire').fill('Réponse reçue de l’École doctorale')
  await sheet.getByRole('button', { name: 'Ajouter le commentaire' }).click()
  await expect(sheet.getByText('Réponse reçue de l’École doctorale').first()).toBeVisible()
  await page.keyboard.press('Escape')

  // Results come while typing, without Enter; the focus stays in the field.
  const field = page.getByRole('searchbox', { name: 'Rechercher' })
  await field.pressSequentially('ecole doctorale')
  await expect(page).toHaveURL(/\/recherche\?q=ecole/)
  await expect(page.getByText(/1 résultat pour/)).toBeVisible()
  await expect(field).toBeFocused()
  await expect(page.getByRole('button', { name: new RegExp(URGENT) })).toBeVisible()
  await expect(page.getByText("Trouvée dans un commentaire ou l'historique")).toBeVisible()
  await expectNoSeriousViolation(page)

  // Clearing the field goes back to the page she was on.
  await field.fill('')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Planning' })).toBeVisible()

  // A filter narrows Planning to the urgent task.
  await page.getByRole('link', { name: 'Planning' }).click()
  await expect(page.getByRole('button', { name: MODERATE, exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Filtres/ }).click()
  await page.getByLabel('Urgente').check()
  await expectNoSeriousViolation(page)
  await page.getByRole('contentinfo').getByRole('button', { name: 'Fermer' }).click()
  await expect(page.getByRole('button', { name: /Filtres.*actifs/ })).toBeVisible()
  await expect(page.getByRole('button', { name: URGENT, exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: MODERATE, exact: true })).toBeHidden()

  // The month view shows the filtered task and the 25 December holiday; a day opens with
  // « Retour au mois ».
  await page.getByRole('radio', { name: 'Mois' }).click()
  await expect(page).toHaveURL(/vue=mois/)
  await expect(page.locator('[data-date="2026-12-10"] .day__chip-text')).toHaveText(URGENT)
  await expect(page.locator('[data-date="2026-12-25"] .day__holiday')).toHaveText('Noël')
  await expectNoSeriousViolation(page)
  await page.locator('[data-date="2026-12-10"]').click()
  await expect(page.getByRole('heading', { level: 2, name: /jeudi 10 décembre/i })).toBeVisible()
  await page.getByRole('link', { name: 'Retour au mois' }).click()
  await expect(page.getByRole('radio', { name: 'Mois' })).toBeChecked()
  await expectNoSeriousViolation(page)

  // The other screens open without a serious accessibility defect.
  for (const name of ['Catégories', 'Tâches terminées', 'Ressources', 'Paramètres']) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expectNoSeriousViolation(page)
  }
})
