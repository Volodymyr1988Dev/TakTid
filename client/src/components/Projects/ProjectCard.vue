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
  <div class="project-card" @click="emit('select', project)">
    <div class="project-info">
      <strong class="project-city">
        {{ project.city }}
      </strong>

      <span class="project-arrow" aria-hidden="true">
        ➤
      </span>

      <span class="project-address">
        {{ project.address }}
      </span>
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
      <li class="danger" @click="confirmDelete">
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
  gap: 10px;

  min-height: 62px;
  padding: 12px 14px;
  box-sizing: border-box;

  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;

  box-shadow: 0 2px 7px rgba(15, 23, 42, 0.04);

  cursor: pointer;

  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.15s ease;
}

.project-card:hover {
  border-color: #bfdbfe;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.07);
}

.project-card:active {
  transform: scale(0.995);
}

.project-info {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;

  flex: 1;
  min-width: 0;

  line-height: 1.5;
}

.project-city {
  color: #1e293b;
  font-size: 14px;
  font-weight: 700;

  overflow-wrap: anywhere;
}

.project-arrow {
  flex-shrink: 0;
  color: #2563eb;
  font-size: 12px;
}

.project-address {
  color: #64748b;
  font-size: 14px;

  min-width: 0;
  overflow-wrap: anywhere;
  word-break: normal;
}

/* Кнопка налаштувань */

.project-settings {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  width: 34px;
  height: 34px;
  margin-left: 4px;

  border: none;
  border-radius: 8px;

  background: transparent;
  color: #64748b;

  font-size: 24px;
  cursor: pointer;
}

.project-settings:hover {
  background: #f1f5f9;
  color: #1e293b;
}

/* Меню */

.menu {
  position: absolute;
  z-index: 5;
  top: calc(100% - 2px);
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