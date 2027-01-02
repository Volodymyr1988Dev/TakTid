<script setup lang="ts">
import { ref } from 'vue'
//import { useProjectStore } from '../../stores/project.store';
import type { Project } from '../../types/Project.dto'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const props = defineProps<{
  project: Project
  isAdmin: boolean
}>()

const emit = defineEmits<{
  (e: 'select', project: Project): void
  (e: 'deleted', id: string): void
  (e: 'upload', project: Project): void
}>()

const openMenu = ref(false)
//const projectStore = useProjectStore()
function toggleMenu(e: MouseEvent) {
  e.stopPropagation()
  openMenu.value = !openMenu.value
}

async function confirmDelete(e: MouseEvent) {
  e.stopPropagation()
  if (!confirm(t('project.confirmDelete'))) return
  //await projectStore.removeProject(props.project.id)
  emit('deleted', props.project.id)
}
</script>
<!--
<template>
  <div
    class="project-card"
    @click="emit('select', project)"
  >
    <div class="info">
      <strong class="info-strong">{{ project.city }}  </strong>
      <span class="space">  ➤  </span>
      <span class="change-hint">{{ project.address }}</span>
    </div>

    <span
      v-if="isAdmin"
      class="dots"
      @click="toggleMenu"
    >
      ⚙️
    </span>

    <ul
      v-if="openMenu"
      class="menu"
    >
      <li>{{ t('project.info') }}</li>
      <li
        class="danger"
        @click="confirmDelete"
      >
        {{ t('common.delete') }}
      </li>
    </ul>
  </div>
</template>-->

<template>
  <div
    class="project-card"
    @click="emit('select', project)"
  >
    <div class="project-content">
      <div class="project-location">
        <span class="location-icon">⌖</span>

        <div class="project-text">
          <strong>{{ project.city }}</strong>
          <span>{{ project.address }}</span>
        </div>
      </div>
    </div>

    <button
      v-if="isAdmin"
      class="project-settings"
      type="button"
      aria-label="Project settings"
      @click="toggleMenu"
    >
      ⋮
    </button>

    <ul
      v-if="openMenu"
      class="menu"
      @click.stop
    >
      <li>{{ t('project.info') }}</li>

      <li
        class="danger"
        @click="confirmDelete"
      >
        {{ t('common.delete') }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.project-card {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 76px;
  padding: 12px 14px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 15px;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.04);
  cursor: pointer;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    border-color 0.15s ease;
}

.project-card:hover {
  border-color: #cbd5e1;
  box-shadow: 0 5px 15px rgba(15, 23, 42, 0.08);
}

.project-card:active {
  transform: scale(0.99);
}

.project-content {
  min-width: 0;
  flex: 1;
}

.project-location {
  display: flex;
  align-items: center;
  gap: 12px;
}

.location-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  background: #eff6ff;
  color: #2563eb;
  font-size: 23px;
}

.project-text {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.project-text strong {
  color: #1e293b;
  font-size: 15px;
  font-weight: 700;
}

.project-text span {
  color: #64748b;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.project-settings {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  margin-left: 8px;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: #64748b;
  font-size: 25px;
  cursor: pointer;
}

.project-settings:hover {
  background: #f1f5f9;
  color: #1e293b;
}

.menu {
  position: absolute;
  z-index: 5;
  top: 55px;
  right: 10px;
  min-width: 150px;
  margin: 0;
  padding: 6px;
  list-style: none;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14);
}

.menu li {
  padding: 10px 12px;
  border-radius: 7px;
  font-size: 14px;
  cursor: pointer;
}

.menu li:hover {
  background: #f1f5f9;
}

.menu .danger {
  color: #dc2626;
}
</style>