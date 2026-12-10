<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useToasts } from '@/components/ui/useToasts'
import { backups, type Backup } from '@/data/queries'
import { useDataStore } from '@/stores/data'
import { instantInWords, sizeInWords } from './backupLabels'

const data = useDataStore()
const toasts = useToasts()
const folder = ref('')
const copies = ref<Backup[]>([])
const busy = ref<string | null>(null)
const restoring = ref<Backup | null>(null)
const confirmOpen = ref(false)

async function refresh() {
  try {
    ;[folder.value, copies.value] = await Promise.all([backups.folder(), backups.list()])
  } catch {
    copies.value = []
  }
}
onMounted(refresh)

/** `done` is the bandeau shown after it worked; `''` shows nothing (cancelled dialog). */
async function run(key: string, action: () => Promise<unknown>, done: string | (() => string)) {
  if (busy.value) return
  busy.value = key
  try {
    await action()
    await refresh()
    const message = typeof done === 'string' ? done : done()
    if (message) toasts.push({ message, actionLabel: 'Fermer' })
  } catch (e) {
    const message = e instanceof Error && e.message.includes(' ') ? e.message : 'Échec. Réessayez.'
    toasts.push({ message, actionLabel: 'Fermer' })
  } finally {
    busy.value = null
  }
}

function askRestore(copy: Backup) {
  restoring.value = copy
  confirmOpen.value = true
}

const restore = () => {
  const copy = restoring.value
  if (copy) void run(copy.name, () => backups.restore(copy.name), 'Copie restaurée')
}
let imported = false
const importFile = () =>
  run(
    'import',
    async () => (imported = await backups.import()),
    () => (imported ? 'Fichier restauré' : ''),
  )
</script>

<template>
  <div class="backup">
    <p class="backup__status" role="status">
      <template v-if="data.backupStatus.lastBackupAt">
        Dernière sauvegarde : {{ instantInWords(data.backupStatus.lastBackupAt) }}.
      </template>
      <template v-else>Aucune sauvegarde pour l'instant.</template>
      <span v-if="data.backupStatus.lastError" class="backup__error">
        {{ data.backupStatus.lastError }}
      </span>
    </p>
    <AppButton
      :loading="busy === 'create'"
      @click="run('create', backups.create, 'Sauvegarde faite')"
    >
      Sauvegarder maintenant
    </AppButton>
    <div class="backup__folder">
      <p class="backup__path">
        Dossier de sauvegarde : <span>{{ folder }}</span>
      </p>
      <p class="backup__hint">
        Des copies sur cet ordinateur ne survivent pas à sa perte : choisissez plutôt un lecteur
        réseau ou une clé USB.
      </p>
      <div class="backup__actions">
        <AppButton size="sm" variant="secondary" @click="run('folder', backups.chooseFolder, '')">
          Changer de dossier
        </AppButton>
        <AppButton size="sm" variant="ghost" @click="run('open', backups.openFolder, '')">
          Ouvrir le dossier
        </AppButton>
      </div>
    </div>
    <h3 class="backup__sub">Restaurer une copie</h3>
    <ul v-if="copies.length" class="backup__list">
      <li v-for="copy in copies" :key="copy.name" class="backup__item">
        <span>{{ instantInWords(copy.savedAt) }} · {{ sizeInWords(copy.size) }}</span>
        <AppButton
          size="sm"
          variant="secondary"
          :loading="busy === copy.name"
          :aria-label="`Restaurer la copie de ${instantInWords(copy.savedAt)}`"
          @click="askRestore(copy)"
        >
          Restaurer
        </AppButton>
      </li>
    </ul>
    <p v-else class="backup__empty">Aucune copie pour l'instant.</p>
    <AppButton variant="ghost" :loading="busy === 'import'" @click="importFile">
      Restaurer depuis un fichier…
    </AppButton>
    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Restaurer cette copie ?"
      confirm-label="Restaurer"
      @confirm="restore"
    >
      <p>
        L'agenda reprend l'état de cette copie. L'état actuel est d'abord sauvegardé : vous pourrez
        y revenir.
      </p>
    </ConfirmDialog>
  </div>
</template>

<style scoped lang="scss">
.backup {
  display: grid;
  gap: var(--space-4);
  justify-items: start;
}

.backup p {
  margin: 0;
}

.backup__error {
  display: block;
  color: var(--color-danger-ink);
}

.backup__path span {
  overflow-wrap: break-word;
  font-weight: var(--font-weight-medium);
}

.backup__folder,
.backup__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.backup__folder {
  flex-direction: column;
}

.backup__hint {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.backup__sub {
  margin: 0;
  font-size: var(--font-size-md);
}

.backup__list {
  display: grid;
  gap: var(--space-2);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.backup__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
}

.backup__empty {
  color: var(--color-text-muted);
}
</style>
