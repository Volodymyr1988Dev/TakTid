<script setup lang="ts">
import { computed, ref } from 'vue'

import BottomTabs from '../components/bottomTabs/BottomTabs.vue'
import TimeTab from '../pages/TimeTabs.vue'
import ProjectsTab from '../pages/ProjectTab.vue'
import AppHeader from '../components/ui/AppHeader.vue'
import ProjectInfo from '../pages/ProjectInfo.vue'
import { useAuthStore } from '../stores/auth.store'
import { useProjectNavigationStore } from '../stores/projectNavigation.store'
import StatsPage from '../pages/StatsPage.vue'
import MaterialListForm from './MaterialListForm.vue'
import HelperTab from './HelperTab.vue'
import SavedTab from '../pages/SavedTab.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const auth = useAuthStore()
const projectNav = useProjectNavigationStore()
const isAdmin = computed(() => {
  if (!auth.isInitialized) return false
  return auth.user?.isAdmin === true
})
const bottomTab = ref<'time' | 'projects' | 'list' | 'helpers' | 'stats' | 'saved'>('time')
</script>

<template>
  <AppHeader />
  <div 
    v-if="!auth.isInitialized" 
    class="page"
  >
    {{ t('common.loading') }}...
  </div>
  <div v-else class="page">
    <!--v-if="bottomTab === 'time'"  v-if="auth.isAuthenticated && bottomTab === 'time'"-->
    <TimeTab 
    v-if="bottomTab === 'time'"
    :is-admin="isAdmin" 
    />
    <ProjectsTab
      v-else-if="bottomTab === 'projects' && !projectNav.selectedProjectId"
      mode="details"
      :project-id="projectNav.selectedProjectId"
      @back="projectNav.closeProject"
    />
    <ProjectInfo
      v-else-if="bottomTab === 'projects' && projectNav.selectedProjectId"
      :project-id="projectNav.selectedProjectId!"
      :is-admin="isAdmin"
      @back="projectNav.closeProject"
    />
    <MaterialListForm 
      v-else-if="bottomTab === 'list'" 
      :is-admin="isAdmin"
      :project-id="projectNav.selectedProjectId!"
      @back="projectNav.closeProject"

    />
    <HelperTab
      v-else-if="bottomTab === 'helpers'"
      mode="helpers"
    />
    <StatsPage v-else-if="bottomTab === 'stats' && isAdmin" />
    <SavedTab v-else-if="bottomTab === 'saved'" 
      :is-admin="isAdmin"
    />
    <BottomTabs
      v-model="bottomTab"
      :is-admin="isAdmin"
    />
  </div>
</template>
<style scoped>
.page {
  padding-top: 56px;
  padding-bottom: 60px;
}
</style>