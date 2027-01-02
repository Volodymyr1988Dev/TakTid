<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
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
const menuContainer = ref<HTMLElement | null>(null)
function toggleMenu(e: MouseEvent) {
  e.stopPropagation()
  openMenu.value = !openMenu.value
}

function closeMenuOnOutsideClick(e: PointerEvent) {
  const target = e.target as Node

  if (
    menuContainer.value &&
    !menuContainer.value.contains(target)
  ) {
    openMenu.value = false
  }
}
function handleEscape(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    openMenu.value = false
  }
}


async function confirmDelete(e: MouseEvent) {
  e.stopPropagation()
  if (!confirm(t('project.confirmDelete'))) return
  //await projectStore.removeProject(props.project.id)
  openMenu.value = false
  emit('deleted', props.project.id)
}
onMounted(() => {
  document.addEventListener('pointerdown', closeMenuOnOutsideClick)
  document.addEventListener('keydown', handleEscape)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeMenuOnOutsideClick)
  document.removeEventListener('keydown', handleEscape)
})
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

    <div
      v-if="isAdmin"
      ref="menuContainer"
      class="project-menu-container"
    >
      <button
        class="project-settings"
        type="button"
        aria-label="Project settings"
        :aria-expanded="openMenu"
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
  </div>
</template>

<style scoped>
.project-card {
  position: relative;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  padding: 7px 10px;
  box-sizing: border-box;

  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;

  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.035);

  cursor: pointer;

  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.project-card:hover {
  border-color: #bfdbfe;
  box-shadow: 0 3px 9px rgba(15, 23, 42, 0.06);
}

.project-info {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;

  flex: 1;
  min-width: 0;

  line-height: 1.45;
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
  font-size: 11px;
}

.project-address {
  min-width: 0;

  color: #64748b;
  font-size: 14px;

  overflow-wrap: anywhere;
  word-break: normal;
}

/* Контейнер кнопки та меню */

.project-menu-container {
  position: relative;
  flex-shrink: 0;
  align-self: center;
}

.project-settings {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 30px;
  height: 30px;

  border: none;
  border-radius: 7px;

  background: transparent;
  color: #64748b;

  font-size: 23px;
  line-height: 1;

  cursor: pointer;
}

.project-settings:hover {
  background: #f1f5f9;
  color: #1e293b;
}

/* Меню безпосередньо під трьома крапками */

.menu {
  position: absolute;
  z-index: 20;

  top: calc(100% + 5px);
  right: 0;

  min-width: 150px;
  margin: 0;
  padding: 5px;

  list-style: none;

  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 9px;

  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.14);
}

.menu li {
  padding: 9px 11px;
  border-radius: 6px;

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