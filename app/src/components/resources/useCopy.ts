import { useToasts } from '@/components/ui/useToasts'

/** Copies text and says so with a discreet bandeau; a refusal of the browser is told too. */
export function useCopy() {
  const toasts = useToasts()
  return async function copy(text: string, done: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text)
      toasts.push({ message: done, actionLabel: 'Fermer' })
      return true
    } catch {
      toasts.push({
        message: "Le navigateur n'a pas permis la copie. Sélectionnez le texte à la main.",
        actionLabel: 'Fermer',
      })
      return false
    }
  }
}
