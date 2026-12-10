import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { calendarRedirect } from '@/components/planning/planningRoute'
import { NAVIGATION } from '@/components/shell/navigation'
import { lockRoutes } from './guard'
import { scrollBehavior } from './liveSearch'

const pages: Record<string, () => Promise<unknown>> = {
  planning: () => import('@/pages/PlanningPage.vue'),
  priorites: () => import('@/pages/PrioritiesPage.vue'),
  suivis: () => import('@/pages/FollowUpsPage.vue'),
  categories: () => import('@/pages/CategoriesPage.vue'),
  terminees: () => import('@/pages/CompletedPage.vue'),
  ressources: () => import('@/pages/ResourcesPage.vue'),
  bilan: () => import('@/pages/ReviewPage.vue'),
  parametres: () => import('@/pages/SettingsPage.vue'),
}

export const routes: RouteRecordRaw[] = [
  ...NAVIGATION.map((entry) => ({
    path: entry.path,
    name: entry.name,
    component: pages[entry.name] as () => Promise<never>,
    meta: { title: entry.title },
  })),
  {
    path: '/jour/:date?',
    name: 'jour',
    component: pages.planning as () => Promise<never>,
    meta: { title: 'Planning' },
  },
  { path: '/calendrier', redirect: (to) => calendarRedirect(to.query) },
  ...(import.meta.env.DEV
    ? [
        {
          path: '/design-system',
          name: 'design-system',
          component: () => import('@/pages/DesignSystemPage.vue'),
          meta: { title: 'Système de design' },
        },
      ]
    : []),
  {
    path: '/recherche',
    name: 'recherche',
    component: () => import('@/pages/SearchPage.vue'),
    meta: { title: 'Recherche' },
  },
  ...lockRoutes,
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior,
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${String(to.meta.title)} · Agenda` : 'Agenda'
})
