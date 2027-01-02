<script setup lang="ts">
import { ref } from 'vue'
import api from '../../api/axios'
import type { Project } from '../../types/Project.dto'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'created', project: Project): void
}>()

const city = ref('')
const address = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')

function close() {
  if (isSubmitting.value) return
  emit('close')
}

async function submit() {
  if (isSubmitting.value) return

  const trimmedCity = city.value.trim()
  const trimmedAddress = address.value.trim()

  if (!trimmedCity || !trimmedAddress) {
    errorMessage.value = t('project.fillRequiredFields')
    return
  }

  isSubmitting.value = true
  errorMessage.value = ''

  try {
    const { data } = await api.post('/projects', {
      city: trimmedCity,
      address: trimmedAddress,
    })

    emit('created', data)
    emit('close')
  } catch (error) {
    console.error('Failed to create project:', error)
    errorMessage.value = t('project.createError')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="modal-overlay" @click.self="close">
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal-header">
        <h2>{{ t('common.addProject') }}</h2>

        <button
          class="modal-close"
          type="button"
          :disabled="isSubmitting"
          aria-label="Close"
          @click="close"
        >
          ×
        </button>
      </div>

      <form class="modal-form" @submit.prevent="submit">
        <div class="form-field">
          <label for="project-city">
            {{ t('project.city') }}
          </label>

          <input
            id="project-city"
            v-model="city"
            type="text"
            :placeholder="t('project.city')"
            :disabled="isSubmitting"
            required
          >
        </div>

        <div class="form-field">
          <label for="project-address">
            {{ t('project.address') }}
          </label>

          <input
            id="project-address"
            v-model="address"
            type="text"
            :placeholder="t('project.address')"
            :disabled="isSubmitting"
            required
          >
        </div>

        <p v-if="errorMessage" class="modal-error">
          {{ errorMessage }}
        </p>

        <div class="modal-actions">
          <button
            class="cancel-button"
            type="button"
            :disabled="isSubmitting"
            @click="close"
          >
            {{ t('project.back') }}
          </button>

          <button
            class="submit-button"
            type="submit"
            :disabled="isSubmitting"
          >
            {{
              isSubmitting
                ? '...'
                : t('project.create')
            }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 12px;
  box-sizing: border-box;

  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(3px);

  overflow-y: auto;
}

.modal {
  width: 100%;
  max-width: 440px;

  max-height: calc(100vh - 24px);
  max-height: calc(100dvh - 24px);

  overflow-y: auto;
  overscroll-behavior: contain;

  padding: 22px;
  box-sizing: border-box;

  background: #fff;
  border-radius: 16px;

  box-shadow: 0 15px 45px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  margin-bottom: 22px;
}

.modal-header h2 {
  margin: 0;
  color: #1e293b;
  font-size: 20px;
  font-weight: 700;
}

.modal-close {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 34px;
  height: 34px;

  border: none;
  border-radius: 8px;

  background: #f1f5f9;
  color: #64748b;

  font-size: 25px;
  cursor: pointer;
}

.modal-close:hover {
  background: #e2e8f0;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.form-field label {
  color: #334155;
  font-size: 14px;
  font-weight: 600;
}

.form-field input {
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  box-sizing: border-box;

  border: 1px solid #cbd5e1;
  border-radius: 9px;

  background: #fff;
  color: #1e293b;

  font-size: 14px;
  outline: none;
}

.form-field input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.modal-error {
  margin: 0;
  color: #dc2626;
  font-size: 13px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;

  margin-top: 6px;
}

.modal-actions button {
  min-height: 40px;
  padding: 0 16px;

  border-radius: 9px;

  font-size: 14px;
  font-weight: 600;

  cursor: pointer;
}

.modal-actions button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.cancel-button {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #475569;
}

.submit-button {
  border: none;
  background: #2563eb;
  color: #fff;
}

.submit-button:hover:not(:disabled) {
  background: #1d4ed8;
}

@media (max-width: 480px) {
  .modal {
    padding: 18px;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-actions button {
    width: 100%;
  }
}
</style>