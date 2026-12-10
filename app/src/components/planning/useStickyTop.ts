import { onBeforeUnmount, onMounted, ref } from 'vue'

/** Height of the sticky top bar, so day headers stick right under it (it wraps on phones). */
export function useStickyTop() {
  const top = ref(0)
  let observer: ResizeObserver | null = null
  onMounted(() => {
    const bar = document.querySelector<HTMLElement>('.top-bar')
    if (!bar || typeof ResizeObserver === 'undefined') return
    observer = new ResizeObserver(() => (top.value = bar.offsetHeight))
    observer.observe(bar)
  })
  onBeforeUnmount(() => observer?.disconnect())
  return top
}
