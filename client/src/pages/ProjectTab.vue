<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth.store'
import ProjectCard from '../components/Projects/ProjectCard.vue'
import CreateProjectModal from '../components/Projects/CreateProjectModal.vue'

import type { Project } from '../types/Project.dto'
import type { TimeSuggestion } from '../types/Suggestion.type'
import { TimeKind } from '../types/timeKind.enum'
import { useProjectNavigationStore } from '../stores/projectNavigation.store'
import { useProjectStore } from '../stores/project.store'
import { useI18n } from 'vue-i18n'
import { useAppResume } from '../components/composables/useAppResume'
const { t } = useI18n()

const auth = useAuthStore()
const isAdmin = computed(() => auth.user?.isAdmin === true)

const emit = defineEmits<{
  (e: 'select', s: TimeSuggestion): void
  (e: 'open-details', projectId: string): void
}>()
const props = defineProps<{
  mode: 'select' | 'details'
}>()

const createModalOpen = ref(false)
const projectStore = useProjectStore()
const projectNav = useProjectNavigationStore()
const projects = computed(() => projectStore.projects)
onMounted(() => {
  projectStore.load()
})

useAppResume(async () => {
  await projectStore.load(true)
})


const canCreateProject = computed(() =>
  auth.user?.isAdmin === true ||
  auth.user?.CanCreateProjects === true
)
function removeProject(id: string) {
  projectStore.removeProject(id)
}
function createWorkSuggestion(project: Project): TimeSuggestion {
  return {
    type: TimeKind.WORK,
    title: `${project.city} – ${project.address}`,
    projectId: project.id,
    breakMinutes: 60,
  }
}
function onProjectClick(project: Project) {
  projectStore.select(project)
  if (props.mode === 'select') {
    
    emit('select',createWorkSuggestion(project))
  }
  else {
    projectNav.openProject(project.id)
  }

  if (props.mode === 'details') {
    emit('open-details', project.id)
  }
}

function onProjectCreated(project: Project) {
  projectStore.addProject(project)
}  
</script>

<template>
  <div class="projects">
    <div class="projects-header">
      <div class="projects-heading">
        <h2>{{ t('project.title') }}</h2>
      </div>

      <button
        v-if="canCreateProject"
        class="add-project"
        type="button"
        @click="createModalOpen = true"
      >
        <span class="add-icon">+</span>
        <span>{{ t('common.addProject') }}</span>
      </button>
    </div>

    <div class="project-list-scroll">
      <div v-if="projects.length" class="grid">
        <ProjectCard
          v-for="p in projects"
          :key="p.id"
          :project="p"
          :is-admin="isAdmin"
          @deleted="removeProject"
          @select="onProjectClick(p)"
        />
      </div>
    </div>

    <CreateProjectModal
      v-if="createModalOpen"
      @close="createModalOpen = false"
      @created="onProjectCreated"
    />
  </div>
</template>
<style scoped src="../styles/project-list.css"></style>