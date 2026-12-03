<script setup lang="ts">
import {
  ref,
  watch,
  computed,
  nextTick,
} from 'vue'

import { useI18n } from 'vue-i18n'

import {
  getImageComments,
  createImageComment,
  updateImageComment,
  deleteImageComment,
} from '../api/ProjectImageComments.api'
import { useAuthStore } from '../stores/auth.store'
import type {
  ProjectImageComment,
} from '../api/ProjectImageComments.api'

const props = defineProps<{
  imageId: string
  isAdmin: boolean
  //currentUserId: string
}>()
const authStore = useAuthStore()
const { t } = useI18n()

const comments = ref<ProjectImageComment[]>([])

const content = ref('')
const loading = ref(false)
const submitting = ref(false)
const error = ref('')

const page = ref(1)
const lastPage = ref(1)
const total = ref(0)

const editingId = ref<string | null>(null)
const editingContent = ref('')

const expandedEmojis = ref(false)
const commentsList = ref<HTMLElement | null>(null)

async function scrollCommentsToBottom(): Promise<void> {
  await nextTick()

  const list = commentsList.value

  if (list) {
    list.scrollTop = list.scrollHeight
  }
}

const currentUserId = computed(
  () => authStore.user?.id ?? '',
)
let requestId = 0

const emojis = [
  '😀', '😁', '😂', '🤣',
  '😊', '😍', '🥰', '😘',
  '👍', '👏', '🙏', '💪',
  '❤️', '🔥', '🎉', '😎',
  '🤔', '😢', '😡', '👌',
]

const canSubmit = computed(
  () =>
    content.value.trim().length > 0 &&
    content.value.trim().length <= 2000 &&
    !submitting.value,
)

function addEmoji(emoji: string): void {
  content.value += emoji
}

async function loadComments(
  reset = false,
): Promise<void> {
  if (loading.value) return

  const currentRequest = ++requestId
  const requestedImageId = props.imageId

  if (reset) {
    page.value = 1
    comments.value = []
    total.value = 0
    lastPage.value = 1
    error.value = ''
  }

  loading.value = true

  try {
    const { data } = await getImageComments(
      requestedImageId,
      reset ? 1 : page.value + 1,
      20,
    )

    if (
      currentRequest !== requestId ||
      requestedImageId !== props.imageId
    ) {
      return
    }

    if (reset) {
      comments.value = data.data
    } else {
      comments.value.push(...data.data)
    }

    page.value = data.page
    lastPage.value = data.lastPage
    total.value = data.total

    await nextTick()

   const panel = document.querySelector<HTMLElement>(
      '.image-comments',
    )

    if (!panel) {
      console.warn('Comments panel not found')
      return
    }

    const rows: Array<Record<string, unknown>> = []

    let el: HTMLElement | null = panel

    while (el) {
      const s = getComputedStyle(el)
      const r = el.getBoundingClientRect()

      rows.push({
        element:
          el.tagName +
          (typeof el.className === 'string' && el.className
            ? '.' + el.className.split(' ').join('.')
            : ''),
        position: s.position,
        display: s.display,
        height: Math.round(r.height * 100) / 100,
        width: Math.round(r.width * 100) / 100,
        flex: s.flex,
        flexDirection: s.flexDirection,
        transform: s.transform,
        overflow: s.overflow,
      })

      el = el.parentElement
    }

    console.table(rows)

    console.log('offsetParent:', panel.offsetParent)
    console.log('panel rect:', panel.getBoundingClientRect())

    console.table(
      Array.from(panel.children).map(child => {
        const childEl = child as HTMLElement
        const s = getComputedStyle(childEl)
        const r = childEl.getBoundingClientRect()

        return {
          element: childEl.className || childEl.tagName,
          height: r.height,
          flex: s.flex,
          flexShrink: s.flexShrink,
          minHeight: s.minHeight,
          position: s.position,
        }
      }),
    )

  } catch (err) {
    if (currentRequest === requestId) {
      console.error(
        'Failed to load image comments:',
        err,
      )

      error.value = t('comments.loadError')
    }
  } finally {
    if (currentRequest === requestId) {
      loading.value = false
    }
  }
}

let submitRequestId = 0

async function submitComment(): Promise<void> {
  const value = content.value.trim()

  if (
    !value ||
    value.length > 2000 ||
    submitting.value
  ) {
    return
  }

  const requestedImageId = props.imageId
  const currentSubmitRequest = ++submitRequestId

  submitting.value = true
  error.value = ''

  try {
    const { data } = await createImageComment(
      requestedImageId,
      value,
    )

    // Якщо користувач уже перейшов до іншої фотографії,
    // не додаємо старий коментар у нову гілку.
    if (
      requestedImageId !== props.imageId ||
      currentSubmitRequest !== submitRequestId
    ) {
      return
    }

    comments.value.push(data)
    total.value++

    content.value = ''
    expandedEmojis.value = false
    await scrollCommentsToBottom()
  } catch (err) {
    if (currentSubmitRequest === submitRequestId) {
      console.error(
        'Failed to create comment:',
        err,
      )

      error.value = t('comments.createError')
    }
  } finally {
    if (currentSubmitRequest === submitRequestId) {
      submitting.value = false
    }
  }
}

function startEdit(
  comment: ProjectImageComment,
): void {
  editingId.value = comment.id
  editingContent.value = comment.content
}

function cancelEdit(): void {
  editingId.value = null
  editingContent.value = ''
}

async function saveEdit(
  comment: ProjectImageComment,
): Promise<void> {
  const value = editingContent.value.trim()

  if (!value || value.length > 2000) {
    return
  }

  try {
    const { data } = await updateImageComment(
      comment.id,
      value,
    )

    const index = comments.value.findIndex(
      item => item.id === comment.id,
    )

    if (index !== -1) {
      comments.value[index] = data
    }

    cancelEdit()
  } catch (err) {
    console.error(
      'Failed to update comment:',
      err,
    )

    error.value = t('comments.updateError')
  }
}

async function removeComment(
  comment: ProjectImageComment,
): Promise<void> {
  const confirmed = window.confirm(
    t('comments.confirmDelete'),
  )

  if (!confirmed) {
    return
  }

  try {
    await deleteImageComment(comment.id)

    comments.value = comments.value.filter(
      item => item.id !== comment.id,
    )

    total.value = Math.max(0, total.value - 1)
  } catch (err) {
    console.error(
      'Failed to delete comment:',
      err,
    )

    error.value = t('comments.deleteError')
  }
}

function canEdit(
  comment: ProjectImageComment,
): boolean {
  return comment.userId === currentUserId.value
}

function canDelete(
  comment: ProjectImageComment,
): boolean {
  return (
    canEdit(comment) ||
    props.isAdmin
  )
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString()
}

watch(
  () => props.imageId,
  () => {
    requestId++
    submitRequestId++

    cancelEdit()

    comments.value = []
    content.value = ''

    page.value = 1
    lastPage.value = 1
    total.value = 0

    error.value = ''
    loading.value = false
    submitting.value = false
    expandedEmojis.value = false

    void loadComments(true)
  },
  { immediate: true },
)
</script>

<template>
  <section 
        class="image-comments" 
        @click.stop
    >
    <header class="comments-header">
      <h3>
        {{ t('comments.title') }}
        <span>({{ total }})</span>
      </h3>
    </header>

    <div 
        ref="commentsList"
        class="comments-list"
    >
      <div
        v-if="loading && !comments.length"
        class="comments-status"
      >
        {{ t('comments.loading') }}
      </div>

      <div
        v-else-if="!comments.length"
        class="comments-status"
      >
        {{ t('comments.empty') }}
      </div>

      <article
        v-for="comment in comments"
        :key="comment.id"
        class="comment-item"
      >
        <div class="comment-top">
          <strong>
            {{ comment.author.name }}
          </strong>

          <time>
            {{ formatDate(comment.createdAt) }}
          </time>
        </div>

        <template
          v-if="editingId === comment.id"
        >
          <textarea
            v-model="editingContent"
            maxlength="2000"
            rows="3"
          />

          <div class="comment-edit-actions">
            <button
              type="button"
              @click="saveEdit(comment)"
            >
              {{ t('comments.save') }}
            </button>

            <button
              type="button"
              @click="cancelEdit"
            >
              {{ t('comments.cancel') }}
            </button>
          </div>
        </template>

        <template v-else>
          <p class="comment-content">
            {{ comment.content }}
          </p>

          <div class="comment-actions">
            <button
              v-if="canEdit(comment)"
              type="button"
              @click="startEdit(comment)"
            >
              {{ t('comments.edit') }}
            </button>

            <button
              v-if="canDelete(comment)"
              type="button"
              @click="removeComment(comment)"
            >
              {{ t('comments.delete') }}
            </button>
          </div>
        </template>
      </article>

      <button
        v-if="page < lastPage"
        type="button"
        class="comments-more"
        :disabled="loading"
        @click="loadComments(false)"
      >
        {{ t('comments.loadMore') }}
      </button>
    </div>

    <p
      v-if="error"
      class="comments-error"
    >
      {{ error }}
    </p>

    <form
      class="comment-form"
      @submit.prevent="submitComment"
    >
      <textarea
        v-model="content"
        maxlength="2000"
        rows="3"
        :placeholder="t('comments.placeholder')"
      />

      <div class="comment-form-bottom">
        <button
          type="button"
          class="emoji-toggle"
          @click="expandedEmojis = !expandedEmojis"
        >
          😊
          {{ t('comments.emoji') }}
        </button>

        <span>
          {{ content.length }}/2000
        </span>
      </div>

      <div
        v-if="expandedEmojis"
        class="emoji-picker"
      >
        <button
          v-for="emoji in emojis"
          :key="emoji"
          type="button"
          @click="addEmoji(emoji)"
        >
          {{ emoji }}
        </button>
      </div>

      <button
        type="submit"
        class="comment-submit"
        :disabled="!canSubmit"
      >
        {{
          submitting
            ? t('comments.sending')
            : t('comments.send')
        }}
      </button>
    </form>
  </section>
</template>

<style scoped>
.image-comments {
  position: absolute;
  inset: 0 0 0 auto;
  z-index: 9002;

  display: flex;
  flex-direction: column;

  width: min(360px, 92vw);
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  box-sizing: border-box;

  padding: 18px;
  background: #fff;
  color: #222;

  box-shadow: -5px 0 25px rgb(0 0 0 / 20%);

  touch-action: pan-y;
  overscroll-behavior: contain;
}

.comments-header {
  flex: 0 0 auto;
  border-bottom: 1px solid #e5e7eb;
}

.comments-header h3 {
  margin: 0 0 14px;
  font-size: 18px;
}

.comments-header span {
  color: #888;
  font-weight: 400;
}

.comments-list {
  flex: 1 1 auto;
  min-height: 0;
  height: auto;
  box-sizing: border-box;

  overflow-x: hidden;
  overflow-y: auto;

  padding: 12px 0;

  touch-action: pan-y;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.comments-status {
  padding: 25px 5px;
  color: #777;
  text-align: center;
}

.comment-item {
  display: block;
  flex: 0 0 auto;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}

.comment-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.comment-top strong {
  font-size: 13px;
}

.comment-top time {
  color: #888;
  font-size: 10px;
}

.comment-content {
  margin: 8px 0;
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.comment-actions,
.comment-edit-actions {
  display: flex;
  gap: 12px;
}

.comment-actions button,
.comment-edit-actions button {
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: #2563eb;
  font-size: 12px;
  cursor: pointer;
}

.comment-item textarea,
.comment-form textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 9px;
  font: inherit;
  resize: vertical;
  touch-action: pan-y;
}

.comment-form {
  flex: 0 0 auto;
  min-height: 0;
  padding-top: 12px;
  border-top: 1px solid #e5e7eb;
}

.comment-form-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 7px;
  color: #888;
  font-size: 11px;
}

.emoji-toggle {
  border: 0;
  background: transparent;
  color: #555;
  cursor: pointer;
}

.emoji-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
  padding: 8px;
  border-radius: 9px;
  background: #f3f4f6;
}

.emoji-picker button {
  padding: 5px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  font-size: 21px;
  cursor: pointer;
}

.emoji-picker button:hover {
  background: #ddd;
}

.comment-submit {
  width: 100%;
  margin-top: 10px;
  padding: 10px;
  border: 0;
  border-radius: 9px;
  background: #2563eb;
  color: white;
  font-weight: 600;
  cursor: pointer;
}

.comment-submit:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.comments-more {
  display: block;
  margin: 12px auto;
  padding: 8px 14px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: white;
  cursor: pointer;
}

.comments-error {
  margin: 6px 0 0;
  color: #dc2626;
  font-size: 12px;
}

@media (max-width: 640px) {
  .image-comments {
    inset: auto 0 0;

    width: 100%;
    height: min(75dvh, 600px);
    min-height: 280px;

    padding: 12px;
    border-radius: 16px 16px 0 0;
    box-shadow: 0 -5px 25px rgb(0 0 0 / 25%);
  }

  .comments-header h3 {
    margin-bottom: 8px;
  }
}
  /*.image-comments {
    
    inset: auto 0 0;


    width: 100%;
    height: min(48dvh, 430px);
    padding: 12px;
    border-radius: 16px 16px 0 0;
    box-shadow: 0 -5px 25px rgb(0 0 0 / 25%);
  }
}*/
</style>