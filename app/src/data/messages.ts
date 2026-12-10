const LABELS: Record<string, string> = {
  title_required: 'Le titre est obligatoire.',
  title_too_long: 'Le titre ne peut pas dépasser 200 caractères.',
  follow_requires_date: "Un suivi a besoin d'une date prévue.",
  follow_without_date: "Un suivi a besoin d'une date prévue.",
  category_name_taken: 'Ce nom de catégorie existe déjà.',
  invalid_payload: 'Les informations envoyées ne sont pas valides.',
  invalid_status: "Ce statut n'existe pas.",
  already_done: 'Cette tâche est déjà terminée.',
  not_done: "Cette tâche n'est pas terminée.",
  not_follow: "Cette tâche n'est pas suivie.",
  task_done: "Cette tâche est terminée : rouvrez-la d'abord.",
  already_deleted: 'Cette tâche est déjà dans la corbeille.',
  not_deleted: "Cette tâche n'est pas dans la corbeille.",
  empty_comment: 'Écrivez un commentaire.',
  subtask_not_found: "Cette sous-tâche n'existe plus.",
  name_required: 'Le nom est obligatoire.',
  name_taken: 'Ce nom existe déjà.',
  not_found: "Cet élément n'existe plus.",
}

export const COMMAND_REFUSED = "Cette modification n'a pas pu être faite. Réessayez."

/** French wording of a domain error code; a sentence is kept as it is. */
export function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const o = error as { code?: unknown; message?: unknown }
    if (typeof o.message === 'string' && o.message.includes(' ')) return o.message
    return errorMessage(o.code)
  }
  if (typeof error !== 'string') return COMMAND_REFUSED
  if (error.includes(' ')) return error
  return LABELS[error] ?? COMMAND_REFUSED
}
