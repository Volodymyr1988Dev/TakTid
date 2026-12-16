<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { downloadImage } from '../../utils/downloadImage'
import { useI18n } from 'vue-i18n'

import type { ViewerItem } from '../../types/ViewerItem'
import type { ProjectImage } from '../../types/ProjectImage.type'
import type { ProjectReceipt } from '../../types/projectReceipts.type'
import {
  useProjectImageInteractions,
} from '../../components/composables/useProjectImageInteractions'
import ProjectImageComments from '../../components/ProjectImageComments.vue'

const props = defineProps<{
  projectId: string
  isAdmin: boolean

  imageStore: any
  receiptStore: any

  showImages: boolean
  showReceipts: boolean

  loaded: Set<string>

  sentinel: HTMLElement | null

  viewerOpen: boolean
  viewerType: 'images' | 'receipts'

  viewerItems: ViewerItem[]

  currentViewerItem:
    | ViewerItem
    | null

  scale: number
  translateX: number
  translateY: number

  deletingImage: boolean
}>()

const emit = defineEmits<{
  toggleImages: []
  toggleReceipts: []

  imageLoad: [id: string]

  openImage: [url: string]
  openReceipt: [index: number]

  uploadReceipts: [event: Event]

  delete: [
    item?: ProjectImage | ProjectReceipt,
  ]

  closeViewer: []

  touchStart: [event: TouchEvent]
  touchMove: [event: TouchEvent]
  touchEnd: [event: TouchEvent]

  setSentinel: [
    element: HTMLElement | null,
  ]
}>()

const { t } = useI18n()

const {
  toggleLike,
  toggleBookmark,
  isInteractionBusy,
} = useProjectImageInteractions()

const currentViewerImage = computed<ProjectImage | null>(() => {
  const item = props.currentViewerItem

  if (!item || item.type !== 'image') {
    return null
  }
  /*
  const url = props.currentViewerItem?.url

  if (!url) return null
  */
  return (
    props.imageStore.images.find(
      //(image: ProjectImage) => image.url === url,
      (image: ProjectImage) => image.id === item.id,
    ) ?? null
  )
})

async function handleToggleLike(
  image: ProjectImage,
): Promise<void> {
  try {
    await toggleLike(image)
  } catch {
    // Стан уже повернув composable.
    // Тут можна підключити toast-повідомлення.
  }
}

async function handleDownloadImage(): Promise<void> {
  if (!props.isAdmin || !currentViewerImage.value) {
    return
  }

  try {
    await downloadImage(
      //currentViewerImage.value.url,
      currentViewerImage.value.id,
    )
  } catch (error) {
    console.error('Failed to download image:', error)
  }
}

async function handleToggleBookmark(
  image: ProjectImage,
): Promise<void> {
  try {
    await toggleBookmark(image)
  } catch {
    // Стан уже повернув composable.
  }
}

const receiptInput =
  ref<HTMLInputElement | null>(null)


function handleToggleImages(): void {
  emit('toggleImages')
}

function handleToggleReceipts(): void {
  emit('toggleReceipts')
}

function handleImageLoad(
  id: string,
): void {
  emit('imageLoad', id)
}

function handleOpenImage(
  url: string,
): void {
  emit('openImage', url)
}

function handleOpenReceipt(
  index: string | number,
): void {
  emit(
    'openReceipt',
    Number(index),
  )
}

function handleUploadReceipts(
  event: Event,
): void {
  emit(
    'uploadReceipts',
    event,
  )

  if (receiptInput.value) {
    receiptInput.value.value = ''
  }
}

function handleDelete(
  item?: ProjectImage | ProjectReceipt,
): void {
  emit('delete', item)
}

function handleCloseViewer(): void {
  emit('closeViewer')
}

function handleTouchStart(
  event: TouchEvent,
): void {
  emit(
    'touchStart',
    event,
  )
}

function handleTouchMove(
  event: TouchEvent,
): void {
  emit(
    'touchMove',
    event,
  )
}

function handleTouchEnd(
  event: TouchEvent,
): void {
  emit(
    'touchEnd',
    event,
  )
}

function openReceiptInput(): void {
  receiptInput.value?.click()
}

const commentsOpen = ref(false)

watch(
  [
    () => props.viewerOpen,
    () => props.currentViewerItem?.id,
  ],
  () => {
    commentsOpen.value = false
  },
)
</script>

<template>
  <section class="media-section">
    <!-- ==================== IMAGES ==================== -->

    <button
      type="button"
      class="receipt-btn"
      @click="handleToggleImages"
    >
      {{
        showImages
          ? t('project.hideImages')
          : t('project.showImages')
      }}
    </button>

    <div
      v-if="showImages"
      class="images-grid"
    >
      <div
        v-for="image in imageStore.images"
        :key="image.id"
        class="image-wrapper"
      >
        <div
          v-if="!loaded.has(image.id)"
          class="skeleton"
        />

        <img
          :src="image.url"
          class="image"
          :class="{
            loaded: loaded.has(image.id),
          }"
          loading="lazy"
          alt=""
          @load="
            handleImageLoad(image.id)
          "
          @click="
            handleOpenImage(image.url)
          "
        >

        <div
          v-if="(image.commentsCount ?? 0) > 0"
          class="image-comments-count"
          :aria-label="`${t('photos.comments')}: ${image.commentsCount}`"
        >
          <span aria-hidden="true">💬</span>
          <span>{{ image.commentsCount }}</span>
        </div>

        <div class="image-actions">
          <!-- LIKE -->
          <button
            type="button"
            class="image-action-btn like-btn"
            :class="{ active: image.isLiked }"
            :disabled="isInteractionBusy(image.id, 'like')"
            :title="
              image.isLiked
                ? t('photos.removeLike')
                : t('photos.addLike')
            "
            :aria-label="
              image.isLiked
                ? t('photos.removeLike')
                : t('photos.addLike')
            "
            :aria-pressed="Boolean(image.isLiked)"
            @click.stop="handleToggleLike(image)"
          >
            <span aria-hidden="true">
              {{ image.isLiked ? '♥' : '♡' }}
            </span>
          </button>

          <!-- BOOKMARK -->
          <button
            type="button"
            class="image-action-btn bookmark-btn"
            :class="{ active: image.isBookmarked }"
            :disabled="isInteractionBusy(image.id, 'bookmark')"
            :title="
              image.isBookmarked
                ? t('photos.removeBookmark')
                : t('photos.addBookmark')
            "
            :aria-label="
              image.isBookmarked
                ? t('photos.removeBookmark')
                : t('photos.addBookmark')
            "
            :aria-pressed="Boolean(image.isBookmarked)"
            @click.stop="handleToggleBookmark(image)"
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
            <!--<span aria-hidden="true">
              {{ image.isBookmarked ? '🔖' : '♧' }}
            </span>-->
          </button>
        </div>
      </div>

      <div
        ref="setSentinel"
        class="sentinel"
      />
    </div>

    <!-- ==================== RECEIPTS ==================== -->

    <div class="receipts-section">
      <div class="receipts-header">
        <button
          type="button"
          class="receipt-btn"
          @click="handleToggleReceipts"
        >
          🧾
          {{
            showReceipts
              ? t(
                  'project.hideReceipts',
                )
              : t(
                  'project.showReceipts',
                )
          }}
          ({{ receiptStore.count }})
        </button>

        <button
          type="button"
          class="add-receipt-btn"
          @click="openReceiptInput"
        >
          ➕
          {{ t('project.addReceipt') }}
        </button>
      </div>

      <div
        v-if="showReceipts"
        class="receipt-grid"
      >
        <div
          v-if="receiptStore.loading"
          class="receipt-loading"
        >
          {{
            t(
              'project.loadingReceipts',
            )
          }}
        </div>

        <div
          v-for="(
            receipt,
            index
          ) in receiptStore.receipts"
          :key="receipt.id"
          class="receipt-card"
          @click="
            handleOpenReceipt(index)
          "
        >
          <button
            v-if="isAdmin"
            type="button"
            class="delete-btn"
            :disabled="deletingImage"
            @click.stop="
              handleDelete(receipt)
            "
          >
            🗑
          </button>

          <img
            :src="receipt.url"
            loading="lazy"
            alt=""
          >

          <div class="receipt-date">
            {{ receipt.createdAt }}
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== FULLSCREEN VIEWER ==================== -->

    <div
      v-if="viewerOpen"
      class="image-modal"
      @click="handleCloseViewer"
    >
      <img
        v-if="currentViewerItem"
        :src="currentViewerItem.url"
        class="image-modal-content"
        :style="{
          transform:
            `translate(${translateX}px, ${translateY}px) scale(${scale})`,
        }"
        alt=""
        @click.stop
        @touchstart="
          handleTouchStart($event)
        "
        @touchmove="
          handleTouchMove($event)
        "
        @touchend="
          handleTouchEnd($event)
        "
      >

      <button
        type="button"
        class="image-close"
        @click.stop="handleCloseViewer"
      >
        ✕
      </button>
      <!-- FULLSCREEN LIKE -->
      <button
        v-if="currentViewerImage"
        type="button"
        class="fullscreen-action-btn fullscreen-like"
        :class="{ active: currentViewerImage.isLiked }"
        :disabled="
          isInteractionBusy(currentViewerImage.id, 'like')
        "
        :title="
          currentViewerImage.isLiked
            ? t('photos.removeLike')
            : t('photos.addLike')
        "
        :aria-label="
          currentViewerImage.isLiked
            ? t('photos.removeLike')
            : t('photos.addLike')
        "
        :aria-pressed="Boolean(currentViewerImage.isLiked)"
        @click.stop="handleToggleLike(currentViewerImage)"
      >
        {{ currentViewerImage.isLiked ? '♥' : '♡' }}
      </button>

      <!-- FULLSCREEN BOOKMARK -->
      <button
        v-if="currentViewerImage"
        type="button"
        class="fullscreen-action-btn fullscreen-bookmark"
        :class="{ active: currentViewerImage.isBookmarked }"
        :disabled="
          isInteractionBusy(currentViewerImage.id, 'bookmark')
        "
        :title="
          currentViewerImage.isBookmarked
            ? t('photos.removeBookmark')
            : t('photos.addBookmark')
        "
        :aria-label="
          currentViewerImage.isBookmarked
            ? t('photos.removeBookmark')
            : t('photos.addBookmark')
        "
        :aria-pressed="Boolean(currentViewerImage.isBookmarked)"
        @click.stop="handleToggleBookmark(currentViewerImage)"
      >
      <svg
        class="bookmark-icon"
        :class="{ selected: currentViewerImage.isBookmarked }"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d="M7 3.75h10a1.75 1.75 0 0 1 1.75 1.75v15L12 16l-6.75 4.5v-15A1.75 1.75 0 0 1 7 3.75Z"
        />
      </svg>
        <!--{{ currentViewerImage.isBookmarked ? '🔖' : '▯' }}-->
      </button>
      <button
        v-if="isAdmin && currentViewerImage"
        type="button"
        class="fullscreen-action-btn fullscreen-download"
        :title="t('photos.download')"
        :aria-label="t('photos.download')"
        @click.stop="handleDownloadImage"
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
      <button
        v-if="isAdmin"
        type="button"
        class="image-delete"
        :disabled="deletingImage"
        @click.stop="handleDelete()"
      >
        🗑
      </button>
      <!--class="fullscreen-comments-trigger"-->
      <button
        v-if="currentViewerImage"
        type="button"
        class="fullscreen-comments-bar"
        :class="{ active: commentsOpen }"
        :aria-expanded="commentsOpen"
        :aria-label="`${t('photos.comments')}: ${currentViewerImage.commentsCount ?? 0}`"
        @click.stop="commentsOpen = !commentsOpen"
      >
        <span class="comments-bar-icon">💬</span>
        <span class="comments-bar-text">{{ t('photos.comments') }}</span>
        <!--v-if="currentViewerImage.commentsCount > 0" 
        class="comments-count"-->
        <span class="comments-bar-count">
          {{ currentViewerImage.commentsCount ?? 0 }}
        </span>

        <span class="comments-bar-hint">
          {{ commentsOpen ? '▲' : '＋' }}
        </span>
      </button>

      <!-- Панель коментарів -->
      <ProjectImageComments
        v-if="currentViewerImage && commentsOpen"
        :image-id="currentViewerImage.id"
        :is-admin="isAdmin"
        @count-change="currentViewerImage.commentsCount = $event"
        @close="commentsOpen = false"
      />
    </div>

    <!-- ==================== FILE INPUT ==================== -->

    <input
      ref="receiptInput"
      hidden
      type="file"
      multiple
      accept="image/*"
      @change="handleUploadReceipts"
    >
  </section>
</template>

<style scoped>
.media-section {
  margin-top: 40px;
}

.images-grid {
  column-count: 3;
  column-gap: 10px;
  margin-top: 16px;
}

.image-wrapper {
  position: relative;
  break-inside: avoid;
  margin-bottom: 10px;
}

.image {
  display: block;
  width: 100%;
  border-radius: 8px;
  cursor: zoom-in;
  transition:
    transform .2s,
    opacity .3s;
  opacity: 0;
}

.image.loaded {
  opacity: 1;
}

.image:hover {
  transform: scale(1.03);
}

.skeleton {
  height: 120px;
  border-radius: 8px;
  background: linear-gradient(
    90deg,
    #eee 25%,
    #f5f5f5 37%,
    #eee 63%
  );
  background-size: 400% 100%;
  animation: skeleton 1.2s infinite;
}

.sentinel {
  height: 1px;
}

@keyframes skeleton {
  0% {
    background-position: -200px 0;
  }

  100% {
    background-position: 200px 0;
  }
}

.receipts-section {
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid #e5e7eb;
}

.receipts-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 22px;
}

.receipt-btn,
.add-receipt-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 22px;
  border: none;
  border-radius: 12px;
  color: white;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.receipt-btn {
  background: #2563eb;
}

.add-receipt-btn {
  background: #16a34a;
}

.receipt-btn:hover {
  background: #1d4ed8;
}

.add-receipt-btn:hover {
  background: #15803d;
}

.receipt-btn:disabled,
.add-receipt-btn:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.receipt-grid {
  display: grid;
  grid-template-columns:
    repeat(
      auto-fill,
      minmax(220px, 1fr)
    );
  gap: 22px;
}

.receipt-card {
  position: relative;
  overflow: hidden;
  cursor: pointer;
  border-radius: 16px;
  background: white;
  box-shadow:
    0 10px 30px
    rgba(0, 0, 0, .08);
}

.receipt-card img {
  display: block;
  width: 100%;
  height: 180px;
  aspect-ratio: 4 / 5;
  object-fit: cover;
}

.receipt-date {
  padding: 12px;
  color: #64748b;
  font-size: 13px;
  text-align: center;
  border-top: 1px solid #ececec;
}

.delete-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 20;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: rgba(220, 38, 38, .9);
  color: white;
  cursor: pointer;
}

.delete-btn:disabled {
  opacity: .5;
  cursor: wait;
}

.receipt-loading {
  grid-column: 1 / -1;
  padding: 50px;
  color: #64748b;
  text-align: center;
}

.image-modal {
  position: fixed;
  inset: 0;
  z-index: 8999;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, .9);
  backdrop-filter: blur(8px);
}

.image-modal-content {
  max-width: 95%;
  max-height: 95%;
  border-radius: 10px;
  object-fit: contain;
  touch-action: none;
  cursor: grab;
  box-shadow:
    0 10px 40px
    rgba(0, 0, 0, .6);
  will-change: transform;
}

.image-close {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, .9);
  font-size: 18px;
  cursor: pointer;
}

.image-delete {
  position: absolute;
  top: 20px;
  left: 20px;
  width: 48px;
  height: 48px;
  border: none;
  border-radius: 50%;
  background: rgba(220, 38, 38, .95);
  color: white;
  font-size: 22px;
  cursor: pointer;
}

.image-delete:disabled {
  opacity: .5;
  cursor: wait;
}

.image-actions {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 5;

  display: flex;
  gap: 7px;

  opacity: 0;
  transform: translateY(-4px);
  transition:
    opacity .2s ease,
    transform .2s ease;
}

.image-wrapper:hover .image-actions,
.image-wrapper:focus-within .image-actions {
  opacity: 1;
  transform: translateY(0);
}

.image-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 38px;
  height: 38px;

  padding: 0;
  border: 1px solid rgba(255, 255, 255, .25);
  border-radius: 50%;

  background: rgba(0, 0, 0, .62);
  color: white;

  font-size: 23px;
  line-height: 1;
  cursor: pointer;

  backdrop-filter: blur(5px);
  transition:
    background .2s,
    color .2s,
    transform .2s;
}

.image-action-btn:hover {
  background: rgba(0, 0, 0, .85);
  transform: scale(1.08);
}

.image-action-btn:disabled {
  opacity: .5;
  cursor: wait;
}

.like-btn.active {
  color: #ff3b5c;
}

.bookmark-icon {
  display: block;
  width: 21px;
  height: 21px;
  fill: transparent;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition:
    fill .2s ease,
    transform .2s ease;
}

.bookmark-icon.selected {
  fill: currentColor;
}

.bookmark-btn.active {
  color: #facc15;
}

/* =========================
   FULLSCREEN ACTIONS
========================= */

.fullscreen-action-btn {
  position: absolute;
  top: 20px;
  z-index: 9001;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 46px;
  height: 46px;

  padding: 0;
  border: 1px solid rgba(255, 255, 255, .2);
  border-radius: 50%;

  background: rgba(30, 30, 30, .8);
  color: white;

  font-size: 27px;
  line-height: 1;
  cursor: pointer;

  backdrop-filter: blur(6px);
  transition:
    background .2s,
    transform .2s;
}

.fullscreen-action-btn:hover {
  background: rgba(60, 60, 60, .95);
  transform: scale(1.07);
}

.fullscreen-action-btn:disabled {
  opacity: .5;
  cursor: wait;
}

.fullscreen-like {
  right: 76px;
}

.fullscreen-bookmark {
  right: 132px;
}

.fullscreen-like.active {
  color: #ff3b5c;
}

.fullscreen-bookmark.active {
  color: #facc15;
}
.download-icon {
  display: block;
  width: 23px;
  height: 23px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.fullscreen-download {
  right: 188px;
}
/*
.fullscreen-comments-trigger {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9001;

  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;

  padding: 11px 18px;
  border: 1px solid rgba(255, 255, 255, .2);
  border-radius: 30px;

  background: rgba(25, 25, 25, .82);
  color: white;
  font-size: 14px;
  font-weight: 600;

  cursor: pointer;
  backdrop-filter: blur(8px);
}

.fullscreen-comments-trigger:hover {
  background: rgba(60, 60, 60, .95);
}

.comments-count {
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  display: flex;
  align-items: center;
  justify-content: center;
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

.image-comments-count {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 4;

  display: flex;
  align-items: center;
  gap: 5px;

  padding: 5px 8px;
  border-radius: 20px;

  background: rgb(0 0 0 / 70%);
  color: white;
  font-size: 12px;
  font-weight: 600;

  pointer-events: none;
}

@media (hover: none) {
  .image-actions {
    opacity: 1;
    transform: none;
  }
}

@media (max-width: 768px) {
  .receipts-header {
    align-items: center;
  }

  .receipt-btn,
  .add-receipt-btn {
    width: 100%;
  }

  .receipt-grid {
    grid-template-columns:
      repeat(
        auto-fill,
        minmax(160px, 1fr)
      );
    gap: 16px;
  }
}

@media (max-width: 640px) {
  .images-grid {
    column-count: 2;
  }
  .image-action-btn {
    width: 34px;
    height: 34px;
    font-size: 21px;
  }

  .image-actions {
    top: 7px;
    right: 7px;
    gap: 5px;
  }

  .fullscreen-action-btn {
    top: 14px;
    width: 42px;
    height: 42px;
  }

  .fullscreen-like {
    right: 66px;
  }

  .fullscreen-bookmark {
    right: 116px;
  }

  .fullscreen-download {
    right: 166px;
  }

  .image-close {
    top: 14px;
    right: 14px;
  }
}
</style>