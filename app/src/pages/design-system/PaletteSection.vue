<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { contrastRatio } from '@/styles/contrast'
import { PALETTE_KEYS, PALETTE_LABELS } from '@/styles/palette'

type Row = { name: string; bg: string; ink?: string; ratios: string[] }
const rows = ref<Row[]>([])
const read = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const fmt = (n: number) => n.toFixed(2).replace('.', ',')

onMounted(() => {
  const text = read('--color-text')
  const muted = read('--color-text-muted')
  const focus = read('--color-focus')
  const base = [
    { name: 'Fond crème', bg: '--color-background' },
    { name: 'Menu latéral', bg: '--color-sidebar' },
    { name: 'Rose tendre (principal)', bg: '--color-primary', ink: '--ink-primary' },
  ]
  const pastels = PALETTE_KEYS.map((key) => ({
    name: PALETTE_LABELS[key],
    bg: `--pastel-${key}`,
    ink: `--ink-${key}`,
  }))
  rows.value = [...base, ...pastels].map(({ name, bg, ink }) => {
    const b = read(bg)
    return {
      name,
      bg: `var(${bg})`,
      ink: ink ? `var(${ink})` : undefined,
      ratios: [
        fmt(contrastRatio(text, b)),
        fmt(contrastRatio(muted, b)),
        ink ? fmt(contrastRatio(read(ink), b)) : '—',
        fmt(contrastRatio(focus, b)),
      ],
    }
  })
})
</script>

<template>
  <section class="ds-section">
    <h2>Palette et contrastes mesurés</h2>
    <div class="palette-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Couleur</th>
            <th scope="col">Texte</th>
            <th scope="col">Texte secondaire</th>
            <th scope="col">Encre</th>
            <th scope="col">Focus</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.name">
            <th scope="row">
              <span class="swatch" :style="{ background: row.bg }" aria-hidden="true">
                <span v-if="row.ink" class="swatch__ink" :style="{ background: row.ink }" />
              </span>
              {{ row.name }}
            </th>
            <td v-for="(ratio, i) in row.ratios" :key="i">{{ ratio }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped lang="scss">
.palette-table {
  overflow-x: auto;
}

table {
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;

  th,
  td {
    padding: var(--space-2) var(--space-3);
    border-bottom: var(--border-thin) solid var(--color-hairline);
    text-align: start;
    white-space: nowrap;
  }

  thead th {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  tbody th {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    font-weight: var(--font-weight-medium);
  }
}

.swatch {
  display: inline-grid;
  place-items: end;
  width: 2.5rem;
  height: 1.75rem;
  padding: 3px;
  border: var(--border-thin) solid var(--color-hairline);
  border-radius: var(--radius-sm);
}

.swatch__ink {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: var(--radius-pill);
}
</style>
