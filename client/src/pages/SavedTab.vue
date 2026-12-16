
<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
} from 'vue'

import {
  getMyLikedImages,
  getMyBookmarkedImages,
} from '../api/ProjectImageInteractions.api'

import { useProjectImageInteractions } from '../components/composables/useProjectImageInteractions'
import { useImageViewer } from '../components/composables/projectInfo/useImageViewer'

import type { ProjectImage } from '../types/ProjectImage.type'
import type { ViewerItem } from '../types/ViewerItem'
import { useI18n } from 'vue-i18n'
import { downloadImage } from '../utils/downloadImage'
import ProjectImageComments from '../components/ProjectImageComments.vue'
const { t } = useI18n()

const props = defineProps<{
  isAdmin: boolean
}>()

type SavedMode = 'likes' | 'bookmarks'
type InteractionType = 'like' | 'bookmark'

interface SavedImagesResponse {
  data: ProjectImage[]
  total: number
  page: number
  lastPage: number
}

const mode = ref<SavedMode>('likes')

const images = ref<ProjectImage[]>([])
const loading = ref(false)
const loadingMore = ref(false)
const error = ref('')
const page = ref(1)
const lastPage = ref(1)
const total = ref(0)

let requestId = 0

const {
  toggleLike,
  toggleBookmark,
  isInteractionBusy,
} = useProjectImageInteractions()

const viewer = useImageViewer()

const {
  viewerOpen,
  viewerItems,
  viewerIndex,
  currentViewerItem,
  scale,
  translateX,
  translateY,
  openViewer,
  closeViewer,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  replaceViewerItems,
} = viewer

const commentsOpen = ref(false)

watch(
  [
    () => viewerOpen.value,
    () => currentViewerItem.value?.id,
  ],
  () => {
    commentsOpen.value = false
  },
)

function updateCommentsCount(count: number): void {
  if (!currentImage.value) return

  currentImage.value.commentsCount = count
}

const hasMore = computed(
  () => page.value < lastPage.value,
)

const currentImage = computed<ProjectImage | undefined>(
  () => {
    const item = currentViewerItem.value

    if (!item || item.type !== 'image') {
      return undefined
    }

    return images.value.find(
      image => image.id === item.id,
    )
  },
)

const viewerImageStyle = computed(() => ({
  transform: `translate(${translateX.value}px, ${translateY.value}px) scale(${scale.value})`,
  transition: scale.value === 1 ? 'transform 0.2s ease' : 'none',
}))

function normalizeImage(image: ProjectImage): ProjectImage {
  return {
    ...image,
    isLiked: image.isLiked ?? false,
    isBookmarked: image.isBookmarked ?? false,
    commentsCount: image.commentsCount ?? 0,
  }
}

function imageToViewerItem(image: ProjectImage): ViewerItem {
  return {
    id: image.id,
    url: image.url,
    createdAt: image.createdAt,
    type: 'image',
  }
}

function getViewerItems(): ViewerItem[] {
  return images.value.map(imageToViewerItem)
}

function openImage(image: ProjectImage): void {
  const index = images.value.findIndex(
    item => item.id === image.id,
  )

  if (index < 0) {
    return
  }

  openViewer(
    'images',
    getViewerItems(),
    index,
  )
}

async function handleViewerDownload(): Promise<void> {
  if (!props.isAdmin || !currentImage.value) {
    return
  }

  try {
    await downloadImage(
      currentImage.value.url,
      currentImage.value.id,
    )
  } catch (error) {
    console.error('Failed to download saved image:', error)
  }
}

async function loadImages(
  requestedPage = 1,
  reset = false,
): Promise<void> {
  if (loading.value || loadingMore.value) {
    return
  }

  const currentRequestId = ++requestId
  const requestedMode = mode.value

  if (reset) {
    loading.value = true
    error.value = ''
    images.value = []
    page.value = 1
    lastPage.value = 1
    total.value = 0
  } else {
    loadingMore.value = true
    error.value = ''
  }

  try {
    const response = requestedMode === 'likes'
      ? await getMyLikedImages(requestedPage, 20)
      : await getMyBookmarkedImages(requestedPage, 20)

    // Не дозволяємо старому запиту перезаписати нову вкладку.
    if (
      currentRequestId !== requestId ||
      requestedMode !== mode.value
    ) {
      return
    }

    const result = response.data as SavedImagesResponse

    const normalized = (result.data ?? []).map(normalizeImage)

    if (reset || requestedPage === 1) {
      images.value = normalized
    } else {
      const existingIds = new Set(
        images.value.map(image => image.id),
      )

      images.value.push(
        ...normalized.filter(
          image => !existingIds.has(image.id),
        ),
      )
    }

    page.value = result.page ?? requestedPage
    lastPage.value = Math.max(
      1,
      result.lastPage ?? 1,
    )
    total.value = result.total ?? images.value.length
  } catch (err) {
    if (currentRequestId === requestId) {
      console.error('Failed to load saved images:', err)
      error.value = t('saved.loadError')
    }
  } finally {
    if (currentRequestId === requestId) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

async function loadMore(): Promise<void> {
  if (
    !hasMore.value ||
    loading.value ||
    loadingMore.value
  ) {
    return
  }

  await loadImages(page.value + 1)
}

function updateViewerAfterListChange(
  removedImageId: string,
): void {
  if (!viewerOpen.value) {
    return
  }

  const activeId = currentViewerItem.value?.id
  const nextItems = getViewerItems()

  if (!nextItems.length) {
    closeViewer()
    return
  }

  // Якщо видалили не поточне фото, зберігаємо поточне фото
  // активним навіть тоді, коли його індекс змінився.
  const preferredId =
    activeId && activeId !== removedImageId
      ? activeId
      : undefined

  replaceViewerItems(
    nextItems,
    preferredId,
  )
}

function removeImageFromCurrentList(
  imageId: string,
): void {
  images.value = images.value.filter(
    image => image.id !== imageId,
  )

  total.value = Math.max(0, total.value - 1)

  updateViewerAfterListChange(imageId)
}

async function runInteraction(
  image: ProjectImage,
  type: InteractionType,
): Promise<void> {
  if (isInteractionBusy(image.id, type)) {
    return
  }

  const wasActive = type === 'like'
    ? image.isLiked
    : image.isBookmarked

  try {
    if (type === 'like') {
      await toggleLike(image)
    } else {
      await toggleBookmark(image)
    }

    // У списку вподобаних прибираємо фото після зняття лайка.
    // У списку закладок — після видалення закладки.
    const shouldRemove =
      wasActive &&
      (
        (mode.value === 'likes' && type === 'like') ||
        (mode.value === 'bookmarks' && type === 'bookmark')
      )

    if (shouldRemove) {
      removeImageFromCurrentList(image.id)
    }
  } catch (err) {
    console.error(`Failed to update image ${type}:`, err)
  }
}

function handleLike(image: ProjectImage): void {
  void runInteraction(image, 'like')
}

function handleBookmark(image: ProjectImage): void {
  void runInteraction(image, 'bookmark')
}

function handleViewerLike(): void {
  if (currentImage.value) {
    handleLike(currentImage.value)
  }
}

function handleViewerBookmark(): void {
  if (currentImage.value) {
    handleBookmark(currentImage.value)
  }
}

function retry(): void {
  void loadImages(1, true)
}

watch(
  mode,
  () => {
    // Інвалідуємо попередній запит при перемиканні вкладки.
    requestId++
    loading.value = false
    loadingMore.value = false

    closeViewer()
    void loadImages(1, true)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  requestId++
  closeViewer()
})
</script>

<template>
  <section class="saved-tab">
    <header class="saved-header">
      <h2>{{ t('saved.title') }}</h2>

      <div class="saved-switch">
        <button
          type="button"
          :class="{ active: mode === 'likes' }"
          @click="mode = 'likes'"
        >
          <span class="switch-icon">♥</span>
          {{ t('saved.liked') }}
        </button>

        <button
          type="button"
          :class="{ active: mode === 'bookmarks' }"
          @click="mode = 'bookmarks'"
        >
          <span class="switch-icon">▮</span>
            {{ t('photos.bookmarked') }}
        </button>
      </div>
    </header>

    <div
      v-if="loading && !images.length"
      class="saved-status"
    >
      {{ t('photos.loading') }}
    </div>

    <div
      v-else-if="error && !images.length"
      class="saved-status error"
    >
      <p>{{ error }}</p>
      <button
        type="button"
        class="retry-button"
        @click="retry"
      >
        {{ t('photos.retry') }}
      </button>
    </div>

    <div
      v-else-if="!images.length"
      class="saved-status"
    >
      <span class="empty-icon">
        {{ mode === 'likes' ? '♡' : '▯' }}
      </span>

      <p>
        {{
          mode === 'likes'
            ? t('photos.noLikedImages')
            : t('photos.noBookmarkedImages')
        }}
      </p>
    </div>

    <template v-else>
      <div class="saved-grid">
        <article
          v-for="image in images"
          :key="image.id"
          class="saved-image"
        >
          <button
            type="button"
            class="image-open"
            :aria-label="image.isBookmarked ? t('photos.openPhoto') : t('photos.openPhoto')"
            @click="openImage(image)"
          >

          <div
            v-if="(image.commentsCount ?? 0) > 0"
            class="image-comments-count"
            :aria-label="`${t('photos.comments')}: ${image.commentsCount}`"
          >
            <span>💬</span>
            <span>{{ image.commentsCount }}</span>
          </div>

            <img
              :src="image.url"
              :alt="t('photos.photoAlt')"
              loading="lazy"
            />
          </button>
          <!--
          <div class="image-actions">
            <button
              type="button"
              class="image-action like-action"
              :class="{ selected: image.isLiked }"
              :disabled="isInteractionBusy(image.id, 'like')"
              :aria-label="image.isLiked ? t('photos.removeLike') : t('photos.addLike')"
              @click="handleLike(image)"
            >
              {{ image.isLiked ? '♥' : '♡' }}
            </button>

            <button
              type="button"
              class="image-action bookmark-action"
              :class="{ selected: image.isBookmarked }"
              :disabled="isInteractionBusy(image.id, 'bookmark')"
              :aria-label="image.isBookmarked ? t('photos.removeBookmark') : t('photos.addBookmark')"
              @click="handleBookmark(image)"
            >
              <svg
                class="bookmark-icon"
                :class="{ selected: image.isBookmarked }"
                viewBox="0 0 24 24"
                aria-hidden="true"
                >
                <path
                    d="M7 3.75h10a1.75 1.75 0 0 1 1.75 1.75v15L12 16l-6.75 4.5v-15A1.75 1.75 0 0 1 7 3.75Z"
                />
                </svg>
            </button>
          -->
          <div class="image-actions">
            <!-- У списку вподобаних показуємо тільки серце -->
            <button
              v-if="mode === 'likes'"
              type="button"
              class="image-action like-action"
              :class="{ selected: image.isLiked }"
              :disabled="isInteractionBusy(image.id, 'like')"
              :aria-label="image.isLiked ? t('photos.removeLike') : t('photos.addLike')"
              @click="handleLike(image)"
            >
              {{ image.isLiked ? '♥' : '♡' }}
            </button>

            <!-- У списку закладок показуємо тільки закладку -->
            <button
              v-else
              type="button"
              class="image-action bookmark-action"
              :class="{ selected: image.isBookmarked }"
              :disabled="isInteractionBusy(image.id, 'bookmark')"
              :aria-label="image.isBookmarked ? t('photos.removeBookmark') : t('photos.addBookmark')"
              @click="handleBookmark(image)"
            >
              <svg
                class="bookmark-icon"
                :class="{ selected: image.isBookmarked }"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M7 3.75h10a1.75 1.75 0 0 1 1.75 1.75v15L12 16l-6.75 4.5v-15A1.75 1.75 0 0 1 7 3.75Z"
                />
              </svg>
            </button>
          </div>
        </article>
      </div>

      <div
        v-if="error"
        class="pagination-error"
      >
        {{ error }}
      </div>

      <button
        v-if="hasMore"
        type="button"
        class="load-more"
        :disabled="loadingMore"
        @click="loadMore"
      >
        {{ loadingMore ? t('photos.loading') : t('photos.loadMore') }}
      </button>
      <!-- Показано {{ images.length }} з {{ total }}-->
      <p class="saved-count">
        {{ t('photos.showing', { current: images.length, total }) }}
      </p>
    </template>

    <!-- Повноекранний переглядач використовує той самий
         useImageViewer, що й галерея ProjectInfo. -->
    <Teleport to="body">
      <div
        v-if="viewerOpen && currentViewerItem"
        class="saved-viewer"
        @click.self="closeViewer"
      >
        <button
          type="button"
          class="viewer-close"
          :aria-label="t('photos.closeViewer')"
          @click="closeViewer"
        >
          ×
        </button>
        <div class="viewer-counter">
        {{ viewerIndex + 1 }} / {{ viewerItems.length }}
        </div>
        <!--
        <button
          v-if="currentImage?.isLiked !== undefined"
          type="button"
          class="viewer-action viewer-like"
          :class="{ selected: currentImage.isLiked }"
          :disabled="isInteractionBusy(currentImage.id, 'like')"
          @click="handleViewerLike"
        >
          {{ currentImage.isLiked ? '♥' : '♡' }}
        </button>

        <button
          v-if="currentImage?.isBookmarked !== undefined"
          type="button"
          class="viewer-action viewer-bookmark"
          :class="{ selected: currentImage.isBookmarked }"
          :disabled="isInteractionBusy(currentImage.id, 'bookmark')"
          @click="handleViewerBookmark"
        > <svg
                class="bookmark-icon"
                :class="{ selected: currentImage.isBookmarked }"
                viewBox="0 0 24 24"
                aria-hidden="true"
            >
                <path
                d="M7 3.75h10a1.75 1.75 0 0 1 1.75 1.75v15L12 16l-6.75 4.5v-15A1.75 1.75 0 0 1 7 3.75Z"
                />
            </svg>
        </button>
        -->

        <button
          v-if="currentImage && mode === 'likes'"
          type="button"
          class="viewer-action viewer-like"
          :class="{ selected: currentImage.isLiked }"
          :disabled="isInteractionBusy(currentImage.id, 'like')"
          :aria-label="currentImage.isLiked ? t('photos.removeLike') : t('photos.addLike')"
          @click="handleViewerLike"
        >
          {{ currentImage.isLiked ? '♥' : '♡' }}
        </button>

        <!-- Закладка тільки у вкладці "Закладки" -->
        <button
          v-if="currentImage && mode === 'bookmarks'"
          type="button"
          class="viewer-action viewer-bookmark"
          :class="{ selected: currentImage.isBookmarked }"
          :disabled="isInteractionBusy(currentImage.id, 'bookmark')"
          :aria-label="currentImage.isBookmarked ? t('photos.removeBookmark') : t('photos.addBookmark')"
          @click="handleViewerBookmark"
        >
          <svg
            class="bookmark-icon"
            :class="{ selected: currentImage.isBookmarked }"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M7 3.75h10a1.75 1.75 0 0 1 1.75 1.75v15L12 16l-6.75 4.5v-15A1.75 1.75 0 0 1 7 3.75Z"
            />
          </svg>
        </button>
        <button
            v-if="isAdmin && currentImage"
            type="button"
            class="viewer-action viewer-download"
            :aria-label="t('photos.download')"
            :title="t('photos.download')"
            @click.stop="handleViewerDownload"
            >
            <svg
                viewBox="0 0 24 24"
                class="download-icon"
                aria-hidden="true"
            >
                <path
                d="M12 3.5v11m0 0 4-4m-4 4-4-4M5 16.5v2.25A1.75 1.75 0 0 0 6.75 20.5h10.5A1.75 1.75 0 0 0 19 18.75V16.5"
                />
            </svg>
        </button>
        <!--class="fullscreen-comments-trigger"-->
        <button
          v-if="currentImage"
          type="button"
          class="fullscreen-comments-bar"
          :class="{ active: commentsOpen }"
          :aria-expanded="commentsOpen"
          :aria-label="`${t('photos.comments')}: ${currentImage.commentsCount ?? 0}`"
          @click.stop="commentsOpen = !commentsOpen"
        >
          <span class="comments-bar-icon">💬</span>
          <span class="comments-bar-text">{{ t('photos.comments') }}</span>
          <!--
          <span
            v-if="(currentImage.commentsCount ?? 0) > 0"
            class="comments-count"
          >
            {{ currentImage.commentsCount }}
          </span>
          -->
          <span class="comments-bar-count">
            {{ currentImage.commentsCount ?? 0 }}
          </span>
          <span class="comments-bar-hint">
            {{ commentsOpen ? '▲' : '＋' }}
          </span>
        </button>
        <div
          class="viewer-stage"
          @touchstart="onTouchStart"
          @touchmove="onTouchMove"
          @touchend="onTouchEnd"
          @touchcancel="onTouchEnd"
        >
        
          <img
            :key="currentViewerItem.id"
            class="viewer-image"
            :src="currentViewerItem.url"
            :alt="t('photos.viewerPhotoAlt')"
            :style="viewerImageStyle"
            draggable="false"
          />
        </div>
        <ProjectImageComments
        v-if="currentImage && commentsOpen"
        :image-id="currentImage.id"
        :is-admin="isAdmin"
        @count-change="updateCommentsCount"
        @close="commentsOpen = false"
        />
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.saved-tab {
  width: 100%;
  min-height: 100%;
  padding: 14px 12px 90px;
  box-sizing: border-box;
}

.saved-header {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 18px;
}

.saved-header h2 {
  margin: 0;
  font-size: 21px;
  font-weight: 700;
}

.saved-switch {
  display: flex;
  width: 100%;
  gap: 8px;
  padding: 4px;
  border-radius: 12px;
  background: var(--surface-ground, #f1f1f1);
}

.saved-switch button {
  flex: 1;
  min-width: 0;
  padding: 10px 8px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--text-color-secondary, #777);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.saved-switch button.active {
  background: var(--surface-card, #fff);
  color: var(--text-color, #222);
  box-shadow: 0 1px 4px rgb(0 0 0 / 12%);
}

.switch-icon {
  margin-right: 5px;
}

.saved-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
}

.saved-image {
  position: relative;
  min-width: 0;
  aspect-ratio: 1;
  overflow: hidden;
  background: var(--surface-ground, #eee);
}

.image-open {
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.image-open img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-actions {
  position: absolute;
  right: 5px;
  bottom: 5px;
  display: flex;
  gap: 5px;
}

.image-action {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgb(0 0 0 / 55%);
  color: white;
  font-size: 19px;
  cursor: pointer;
}

.image-action.selected,
.viewer-action.selected {
  color: #ff4d67;
}

.image-action:disabled,
.viewer-action:disabled {
  opacity: 0.5;
  cursor: wait;
}

.saved-status {
  display: flex;
  min-height: 180px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  color: var(--text-color-secondary, #777);
  text-align: center;
}

.saved-status p {
  margin: 0;
}

.saved-status.error,
.pagination-error {
  color: #d64545;
}

.empty-icon {
  font-size: 42px;
  line-height: 1;
}

.retry-button,
.load-more {
  display: block;
  margin: 18px auto;
  padding: 10px 18px;
  border: 1px solid var(--surface-border, #ccc);
  border-radius: 9px;
  background: var(--surface-card, #fff);
  color: var(--text-color, #222);
  font-size: 14px;
  cursor: pointer;
}

.load-more:disabled {
  opacity: 0.6;
  cursor: wait;
}

.saved-count {
  margin: 12px 0;
  color: var(--text-color-secondary, #888);
  font-size: 12px;
  text-align: center;
}

.pagination-error {
  margin-top: 12px;
  font-size: 13px;
  text-align: center;
}

/* Fullscreen viewer */
.saved-viewer {
  position: fixed;
  z-index: 9999;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #000;
  color: #fff;
  touch-action: auto;
}

.viewer-stage {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  touch-action: none;
}

.viewer-image {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
  will-change: transform;
  touch-action: none;
}

.viewer-close {
  position: absolute;
  z-index: 2;
  top: max(14px, env(safe-area-inset-top));
  left: 14px;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgb(40 40 40 / 75%);
  color: #fff;
  font-size: 30px;
  line-height: 1;
  cursor: pointer;
}

.viewer-counter {
  position: absolute;
  z-index: 2;
  top: max(25px, env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 12px;
  border-radius: 20px;
  background: rgb(40 40 40 / 70%);
  color: #fff;
  font-size: 13px;
}

.viewer-action {
  position: absolute;
  z-index: 2;
  top: max(18px, env(safe-area-inset-top));
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgb(40 40 40 / 75%);
  color: #fff;
  font-size: 22px;
  cursor: pointer;
}

.viewer-like {
  right: 64px;
}

.viewer-bookmark {
  right: 14px;
}
.bookmark-icon {
  display: block;
  width: 20px;
  height: 20px;
  fill: transparent;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.bookmark-icon.selected {
  fill: currentColor;
}

.bookmark-action.selected {
  color: #facc15;
}

.viewer-bookmark.selected {
  color: #facc15;
}

.download-icon {
  display: block;
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.viewer-download {
  right: 114px;
}
.image-comments-count {
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 8px;
  border-radius: 20px;
  background: rgb(0 0 0 / 65%);
  color: white;
  font-size: 12px;
  pointer-events: none;
}
/*
.fullscreen-comments-trigger {
  position: absolute;
  z-index: 3;
  right: 14px;
  bottom: max(24px, env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 9px 14px;
  border: 1px solid rgb(255 255 255 / 20%);
  border-radius: 30px;
  background: rgb(25 25 25 / 82%);
  color: white;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  backdrop-filter: blur(8px);
}

.fullscreen-comments-trigger:hover {
  background: rgb(60 60 60 / 95%);
}

.comments-count {
  display: flex;
  min-width: 22px;
  height: 22px;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  border-radius: 20px;
  background: #2563eb;
  font-size: 12px;
}*/
.fullscreen-comments-bar {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9001;

  display: flex;
  align-items: center;
  gap: 10px;

  width: min(420px, calc(100% - 32px));
  min-height: 46px;
  padding: 0 15px;

  border: 1px solid rgba(255, 255, 255, .18);
  border-radius: 10px;

  background: rgba(25, 25, 25, .78);
  color: white;

  font-size: 14px;
  text-align: left;
  cursor: pointer;

  backdrop-filter: blur(8px);
  transition: background .2s ease;
}

.fullscreen-comments-bar:hover,
.fullscreen-comments-bar.active {
  background: rgba(55, 55, 55, .92);
}

.comments-bar-icon {
  font-size: 17px;
}

.comments-bar-text {
  flex: 1;
  opacity: .9;
}

.comments-bar-count {
  min-width: 24px;
  height: 24px;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 0 7px;
  border-radius: 20px;

  background: rgba(255, 255, 255, .16);
  font-size: 12px;
  font-weight: 700;
}

.comments-bar-hint {
  font-size: 12px;
  opacity: .65;
}

@media (min-width: 700px) {
  .saved-tab {
    max-width: 900px;
    margin: 0 auto;
  }

  .saved-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
}
@media (max-width: 500px) {
  .viewer-download {
    right: 164px;
  }
}
</style>
