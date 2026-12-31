<script setup lang="ts">
//import { useToastStore } from '../../stores/toast.store'
import { useToast } from '../composables/useToast';

//const toastStore = useToastStore()
const {toasts} = useToast()
</script>

<template>
  <div class="toast-wrapper">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      :class="['toast', toast.type]"
    >
      {{ toast.message }}
    </div>
  </div>
</template>

<style scoped>
.toast-wrapper {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 9999;

  display: flex;
  flex-direction: column;
  gap: 10px;

  width: max-content;
  max-width: calc(100vw - 40px);

  pointer-events: none;
}

.toast {
  box-sizing: border-box;
  width: 100%;
  /*max-width: 420px;

  margin-bottom: 10px;*/
  padding: 12px 18px;
  border-radius: 8px;
  color: white;
  min-width: 250px;
  font-weight: 500;


  white-space: pre-line;
  overflow-wrap: anywhere;

  box-shadow: 0 4px 12px rgb(0 0 0 / 18%);
  animation: fadeIn 0.3s ease;
}

.success {
  background: #52c41a;
}

.error {
  background: #ff4d4f;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 600px) {
  .toast-wrapper {
    top: 12px;
    right: 12px;
    left: 12px;
    max-width: none;
    width: auto;
  }

  .toast {
    min-width: 0;
    max-width: none;
  }
}

</style>