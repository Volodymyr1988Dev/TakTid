import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'
import LoginView from '../pages/LoginView.vue'
import RegisterView from '../pages/RegisterView.vue'
import DashboardView from '../pages/DashboardView.vue'
import ProjectInfo from '../pages/ProjectInfo.vue'
import ForgotPasswordView from '../pages/ForgotPasswordView.vue'
import ResetPasswordView from '../pages/ResetPasswordView.vue'
//import MaterialCatalogAdmin from '../pages/MaterialCatalogAdmin.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      component: LoginView,
      meta: { guestOnly: true },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: ForgotPasswordView,
      meta: { requiresAuth: false },
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: ResetPasswordView,
      meta: { requiresAuth: false },
    },
    {
      path: '/register',
      component: RegisterView,
      meta: { guestOnly: true },
    },
    {
      path: '/dashboard',
      component: DashboardView,
      meta: { requiresAuth: true },
    },
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/projects/:id',
      component: ProjectInfo,
      meta: { requiresAuth: true },
    },
    {
      path: '/account',
      component: () => import('../pages/AccountView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/material-catalog',
      name: 'material-catalog',
      //component: () => import('../pages/MaterialCatalogAdmin.vue'),
      /*component: () => {
        console.log('[ROUTE] MaterialCatalog import START');

        return import('../pages/MaterialCatalogAdmin.vue')
          .then((module) => {
            console.log('[ROUTE] MaterialCatalog import SUCCESS');
            return module;
          })
          .catch((error) => {
            console.error('[ROUTE] MaterialCatalog import FAILED', error);
            throw error;
          });
      },*/
      component: () => {
        console.log('[ROUTE TEST] Import START');

        return import('../pages/MaterialCatalogTest.vue')
          .then((module) => {
            console.log('[ROUTE TEST] Import SUCCESS');
            return module;
          })
          .catch((error) => {
            console.error('[ROUTE TEST] Import FAILED', error);
            throw error;
          });
      },
      meta: {
        requiresAuth: true,
        requiresAdmin: true,
      },
    },

  ],
})
/*
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.isInitialized) {
    await auth.initAuth()
  }
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return '/login'
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return '/dashboard'
  }
  if (to.meta.requiresAdmin && !auth.user?.isAdmin) {
    return '/dashboard'
  }
  return true
})*/

router.beforeEach(async (to, from) => {
  console.log('[ROUTER] beforeEach START', {
    to: to.fullPath,
    from: from.fullPath,
  });

  const auth = useAuthStore();

  console.log('[ROUTER] Auth state:', {
    isInitialized: auth.isInitialized,
    isAuthenticated: auth.isAuthenticated,
    isAdmin: auth.user?.isAdmin,
    user: auth.user,
  });

  if (!auth.isInitialized) {
    console.log('[ROUTER] Before initAuth');

    try {
      await auth.initAuth();
      console.log('[ROUTER] After initAuth');
    } catch (error) {
      console.error('[ROUTER] initAuth failed:', error);
      return '/login';
    }
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    console.log('[ROUTER] Redirect to login');
    return '/login';
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    console.log('[ROUTER] Redirect to dashboard');
    return '/dashboard';
  }

  if (to.meta.requiresAdmin && !auth.user?.isAdmin) {
    console.log('[ROUTER] Redirect to dashboard: not admin');
    return '/dashboard';
  }

  console.log('[ROUTER] beforeEach END', to.fullPath);

  return true;
});

router.afterEach((to, from, failure) => {
  console.log('[ROUTER] afterEach', {
    to: to.fullPath,
    from: from.fullPath,
    failure,
  });
});

router.onError((error) => {
  console.error('[ROUTER] Navigation error:', error);
});
router.afterEach((to, from, failure) => {
  console.log('[ROUTER] afterEach', {
    to: to.fullPath,
    from: from.fullPath,
    failure,
  });
});

router.onError((error) => {
  console.error('[ROUTER] onError', error);
});

export default router