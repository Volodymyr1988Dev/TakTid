import { createApp } from 'vue'
import { createPinia } from 'pinia';
import router from './router';
import App from './App.vue'
import { useAuthStore } from './stores/auth.store'; 
import dayjs from 'dayjs'
import weekOfYear from 'dayjs/plugin/weekOfYear'
import isoWeek from 'dayjs/plugin/isoWeek'
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter'
import isBetween from 'dayjs/plugin/isBetween'
import { i18n } from './i18n'
import { initLanguage } from './i18nUtils'
import 'dayjs/locale/en'
import 'dayjs/locale/uk'
import 'dayjs/locale/sv'
import 'dayjs/locale/ro'
import 'dayjs/locale/pl'

import './styles/theme.css'
import './styles/calendar.css'
import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import 'primeicons/primeicons.css'

dayjs.extend(weekOfYear)
dayjs.extend(isoWeek)
dayjs.extend(isSameOrAfter)
dayjs.extend(isBetween)

const app = createApp(App);
const pinia = createPinia();


app.use(pinia);
//await setLanguage(i18n.global.locale.value)

app.use(i18n)
await initLanguage()
//const auth = useAuthStore()

app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            darkModeSelector: false
        }
    }
})
const auth = useAuthStore();

await auth.initAuth();

const APP_RESUME_THRESHOLD = 2 * 60 * 1000

let hiddenAt: number | null = null

document.addEventListener(
  'visibilitychange',
  () => {
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      return
    }

    if (
      document.visibilityState !== 'visible' ||
      hiddenAt === null
    ) {
      return
    }

    const hiddenDuration =
      Date.now() - hiddenAt

    hiddenAt = null

    if (hiddenDuration < APP_RESUME_THRESHOLD) {
      return
    }

    window.dispatchEvent(new Event('app:resume'))
  },
)

app.use(router);
/*
let hiddenAt: number | null = null

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden') {
    hiddenAt = Date.now()
    return
  }

  if (document.visibilityState !== 'visible') return
  if (hiddenAt === null) return

  const hiddenDuration = Date.now() - hiddenAt
  hiddenAt = null

  if (hiddenDuration < 2 * 60 * 1000) return

  window.dispatchEvent(new Event('app:resume'))
})*/
/*
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "visible") {
    try {
      await auth.initAuth(true)
      if (auth.isAuthenticated) {
        window.dispatchEvent(new Event('app:resume'))
      } else if (router.currentRoute.value.meta.requiresAuth) {
        await router.replace('/login')
      }
    } catch {
      console.log("Session restore failed")
    }
  }
})*/
await router.isReady()
app.mount('#app')