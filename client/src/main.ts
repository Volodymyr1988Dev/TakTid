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

app.use(i18n)
await initLanguage()

app.use(PrimeVue, {
    theme: {
        preset: Aura,
        options: {
            darkModeSelector: false
        }
    }
})

/*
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
await router.isReady()
app.mount('#app')*/

const auth = useAuthStore();

console.log('[STARTUP] Before auth.initAuth');

try {
  await auth.initAuth();
  console.log('[STARTUP] Auth initialized:', {
    isInitialized: auth.isInitialized,
    isAuthenticated: auth.isAuthenticated,
    user: auth.user,
  });
} catch (error) {
  console.error('[STARTUP] Auth initialization failed:', error);
}

const APP_RESUME_THRESHOLD = 2 * 60 * 1000;

let hiddenAt: number | null = null;

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    hiddenAt = Date.now();
    return;
  }

  if (
    document.visibilityState !== 'visible' ||
    hiddenAt === null
  ) {
    return;
  }

  const hiddenDuration = Date.now() - hiddenAt;
  hiddenAt = null;

  if (hiddenDuration < APP_RESUME_THRESHOLD) {
    return;
  }

  window.dispatchEvent(new Event('app:resume'));
});

console.log('[STARTUP] Before app.use(router)');

app.use(router);

console.log('[STARTUP] Before router.isReady');

try {
  await router.isReady();
  console.log('[STARTUP] Router is ready:', {
    route: router.currentRoute.value.fullPath,
    name: router.currentRoute.value.name,
    matched: router.currentRoute.value.matched.length,
  });
} catch (error) {
  console.error('[STARTUP] Router initialization failed:', error);
}

app.config.errorHandler = (error, /*instance,*/ info) => {
  console.error('[VUE ERROR]', error, info);
};

app.config.warnHandler = (message,/* instance,*/ trace) => {
  console.warn('[VUE WARNING]', message, trace);
};

console.log('[STARTUP] Before app.mount');

app.mount('#app');

console.log('[STARTUP] After app.mount');

console.log('[STARTUP] App HTML:', document.querySelector('#app')?.innerHTML);