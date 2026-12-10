<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { instantInWords } from '@/components/settings/backupLabels'
import AppButton from '@/components/ui/AppButton.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { restoreBackup, startEmpty } from '@/data/backups'
import { afterReplace } from '@/data/session'
import { getStorage, type BackupInfo } from '@/data/storage'
import { useDataStore } from '@/stores/data'
import { useLockStore } from '@/stores/lock'
import LockFrame from './LockFrame.vue'

const data = useDataStore()
const lock = useLockStore()
const router = useRouter()
const copies = ref<BackupInfo[]>([])
const error = ref('')
const busy = ref<string | null>(null)
const confirmEmpty = ref(false)

onMounted(async () => {
  try {
    copies.value = (await getStorage().listBackups()).filter(
      (b) => !b.name.startsWith('agenda-illisible-'),
    )
  } catch {
    copies.value = []
  }
})

async function run(key: string, action: () => Promise<void>) {
  if (busy.value) return
  busy.value = key
  error.value = ''
  try {
    await action()
    afterReplace()
    lock.sync()
    await router.replace('/')
  } catch (e) {
    error.value = e instanceof Error && e.message.includes(' ') ? e.message : 'Échec. Réessayez.'
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <LockFrame v-if="data.unreadableRaw === null" title="Fichier inaccessible" :form="false">
    <p class="unreadable__text">
      L'agenda n'arrive pas à ouvrir son fichier. Fermez l'agenda, puis ouvrez-le de nouveau.
    </p>
  </LockFrame>
  <LockFrame v-else title="Fichier illisible" :error="error" :form="false">
    <p class="unreadable__text">
      L'agenda ne peut pas lire son fichier de données. Le fichier reste intact : choisissez une
      copie de sauvegarde à restaurer.
    </p>
    <ul v-if="copies.length" class="unreadable__list" aria-label="Copies de sauvegarde">
      <li v-for="copy in copies" :key="copy.name" class="unreadable__item">
        <span>{{ instantInWords(copy.savedAt) }}</span>
        <AppButton
          size="sm"
          variant="secondary"
          :loading="busy === copy.name"
          @click="run(copy.name, () => restoreBackup(copy.name))"
        >
          Restaurer
        </AppButton>
      </li>
    </ul>
    <p v-else class="unreadable__text">Aucune copie de sauvegarde n'est disponible.</p>
    <AppButton variant="ghost" :loading="busy === 'empty'" @click="confirmEmpty = true">
      Repartir d'un agenda vide
    </AppButton>
    <ConfirmDialog
      v-model:open="confirmEmpty"
      title="Repartir d'un agenda vide ?"
      confirm-label="Repartir de zéro"
      @confirm="run('empty', () => startEmpty())"
    >
      <p>Le fichier illisible est mis de côté dans le dossier de sauvegarde.</p>
    </ConfirmDialog>
  </LockFrame>
</template>

<style scoped lang="scss">
.unreadable__text {
  margin: 0;
}

.unreadable__list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.unreadable__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
</style>
