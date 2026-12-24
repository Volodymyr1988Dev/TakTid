import {
  onMounted,
  onBeforeUnmount,
} from 'vue'

type AppResumeHandler = () => void | Promise<void>

export function useAppResume(
  callback: AppResumeHandler,
): void {
  const handleResume = (): void => {
    try {
      const result = callback()

      void Promise.resolve(result).catch(error => {
        console.error(
          'App resume handler failed:',
          error,
        )
      })
    } catch (error) {
      console.error(
        'App resume handler failed:',
        error,
      )
    }
  }

  onMounted(() => {
    window.addEventListener(
      'app:resume',
      handleResume,
    )
  })

  onBeforeUnmount(() => {
    window.removeEventListener(
      'app:resume',
      handleResume,
    )
  })
}