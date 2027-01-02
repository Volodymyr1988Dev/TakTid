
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

async function submit() {
  if (isSubmitting.value) return

  if (!city.value.trim() || !address.value.trim()) {
    return
  }

  isSubmitting.value = true
  errorMessage.value = ''

  try {
    const { data } = await api.post('/projects', {
      city: city.value.trim(),
      address: address.value.trim(),
    })

    emit('created', data)
    emit('close')
  } catch (error) {
    console.error('Project creation failed:', error)
    errorMessage.value = 'Failed to create project. Please try again.'
  } finally {
    isSubmitting.value = false
  }
}

function close() {
  if (!isSubmitting.value) {
    emit('close')
  }
}
</script>

<template>
  <div
    class="modal-overlay"
    @click.self="close"
  >
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      :aria-label="t('project.create')"
    >
      <div class="modal-header">
        <div>
          <h2>{{ t('project.create') }}</h2>
          <p>Enter the project location details.</p>
        </div>

        <button
          class="close-button"
          type="button"
          :disabled="isSubmitting"
          aria-label="Close"
          @click="close"
        >
          ×
        </button>
      </div>

      <form @submit.prevent="submit">
        <div class="form-fields">
          <label>
            <span>{{ t('project.city') }}</span>
            <input
              v-model="city"
              type="text"
              :placeholder="t('project.city')"
              required
              maxlength="150"
              autofocus
            >
          </label>

          <label>
            <span>{{ t('project.address') }}</span>
            <input
              v-model="address"
              type="text"
              :placeholder="t('project.address')"
              required
              maxlength="255"
            >
          </label>
        </div>

        <p
          v-if="errorMessage"
          class="error-message"
          role="alert"
        >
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
            :disabled="isSubmitting || !city.trim() || !address.trim()"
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

  padding: 20px;
  box-sizing: border-box;

  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(3px);

  overflow-y: auto;
}

.modal {
  width: 100%;
  max-width: 440px;
  max-height: calc(100% - 20px);

  overflow-y: auto;
  overscroll-behavior: contain;

  padding: 24px;
  box-sizing: border-box;

  background: #fff;
  border-radius: 18px;

  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 25px;
}

.modal-header h2 {
  margin: 0;
  color: #111827;
  font-size: 21px;
  font-weight: 700;
}

.modal-header p {
  margin: 7px 0 0;
  color: #64748b;
  font-size: 13px;
}

.close-button {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  width: 34px;
  height: 34px;

  border: none;
  border-radius: 9px;
  background: #f1f5f9;
  color: #475569;

  font-size: 24px;
  cursor: pointer;
}

.close-button:hover {
  background: #e2e8f0;
}

.form-fields {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-fields label {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-fields label span {
  color: #334155;
  font-size: 13px;
  font-weight: 600;
}

.form-fields input {
  width: 100%;
  min-height: 46px;
  padding: 0 13px;
  box-sizing: border-box;

  border: 1px solid #cbd5e1;
  border-radius: 10px;

  background: #fff;
  color: #1e293b;
  font-size: 15px;

  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.form-fields input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
}

.form-fields input::placeholder {
  color: #94a3b8;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 26px;
}

.cancel-button,
.submit-button {
  min-height: 43px;
  padding: 0 18px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.cancel-button {
  border: 1px solid #dbe3ee;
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

.submit-button:disabled,
.cancel-button:disabled,
.close-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.error-message {
  margin: 15px 0 0;
  color: #dc2626;
  font-size: 13px;
}

@media (max-width: 480px) {
  .modal-overlay {
    padding: 12px;
  }

  .modal {
    padding: 20px;
    border-radius: 15px;
    max-height: calc(100% - 12px);
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .cancel-button,
  .submit-button {
    width: 100%;
  }
}
</style>