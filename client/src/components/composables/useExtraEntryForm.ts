import { ref, computed, watch } from 'vue'
import type { Ref } from 'vue'
import type { DayEntry, ExtraDayEntry } from '../../types/DayEntry.type'
import { useProjectAssignmentStore } from '../../stores/projectAssignment.store'
import { useTimeEntryImages } from './useTimeEntryImages'
import { calculateWorkedMinutes } from '../helpers/time'
import type { ExtraForm } from '../../types/Form.types'
import { TimeKind } from '../../types/timeKind.enum'
import { normalizeBreakMinutes } from '../helpers/time'
import { useToast } from './useToast'
import { useI18n } from 'vue-i18n'


export function useExtraEntryForm(props: {
  date: string
  entry?: ExtraDayEntry | null,
  projectId: Ref<string | null>
}) {
  const { t } = useI18n()
  const assignmentStore = useProjectAssignmentStore()
  const images = useTimeEntryImages()
  const toast = useToast()
  const startRef = ref('07:00')
  const endRef = ref('17:00')
  const breakMinutesRef = ref(30)
  const commentRef = ref('')
  const isEdit = computed(() => props.entry?.type === TimeKind.EXTRA)
  const isSavingRef = ref(false)

  const start = computed({
    get: () => startRef.value,
    set: v => (startRef.value = v),
  })
  const end = computed({
    get: () => endRef.value,
    set: v => (endRef.value = v),
  })
  const breakMinutes = computed({
    get: () => breakMinutesRef.value,
    set: v => (breakMinutesRef.value = v),
  })
  const comment = computed({
    get: () => commentRef.value,
    set: v => (commentRef.value = v),
  })
  const isSaving = computed(() => isSavingRef.value)

  const calculatedHours = computed<number>(() => {
      const minutes = calculateWorkedMinutes(
        normalizeTime(startRef.value),
        normalizeTime(endRef.value),
        normalizeBreakMinutes(breakMinutesRef.value),
      )
      return Number((minutes / 60).toFixed(2))
    })
  function normalizeTime(t: string) {
  return t.slice(0, 5)
  }
  watch(
    () => props.entry,
    e => {
      if (!e || e.type !== TimeKind.EXTRA) return 
      startRef.value = normalizeTime(e.startTime ?? '08:00')
      endRef.value = normalizeTime(e.endTime ?? '17:00')
      breakMinutesRef.value = e.breakMinutes ?? 30
      commentRef.value = e.comment ?? ''
    },
    { immediate: true },
  )

async function save(): Promise<DayEntry | null> {
  if (!props.projectId.value) {
    alert('Project missing')
    return null
  }

  isSavingRef.value = true
  let breakMin: number
  
      try {
        breakMin = normalizeBreakMinutes(breakMinutesRef.value)
      } catch {
        toast.error(t('errors.breakNumber'))
        isSavingRef.value = false
        throw new Error(t('errors.invalidBreak'))
      }
  try {
    let saved

    if (isEdit.value) {
      saved = await assignmentStore.update(props.entry!.id, {
        startTime: normalizeTime(startRef.value),
        endTime: normalizeTime(endRef.value),
        breakMinutes: breakMin,//breakMinutesRef.value,
        comment: commentRef.value,
      })
    } else {
      saved = await assignmentStore.create({
        projectId: props.projectId.value,
        date: props.date,
        startTime: normalizeTime(startRef.value),
        endTime: normalizeTime(endRef.value),
        breakMinutes: breakMin, //normalizeBreakMinutes(breakMinutesRef.value),
        comment: commentRef.value,
      })
    }

    if (!saved.project) {
      throw new Error(t('errors.noProject'))
    }

    try {
      await images.upload(props.projectId.value)
    } catch (e) {
      //console.error('[Images] Upload failed:', e)
      toast.error(t('errors.imageUploadFailed'))
      console.error('[Images] ' + t('errors.imageUploadFailed'), e)
    }

    return {
      type: TimeKind.EXTRA,
      id: saved.id,
      date: saved.date,
      hours: saved.hours,
      startTime: normalizeTime(saved.startTime),
      endTime: normalizeTime(saved.endTime),
      breakMinutes: normalizeBreakMinutes(saved.breakMinutes ?? 0),
      comment: saved.comment ?? '',
      project: saved.project,
      projectId: saved.project.id,
    }
  } finally {
    isSavingRef.value = false
  }
}
  async function remove() {
    if (!isEdit.value) return
    if (!confirm(t('errors.deleteExtraWork'))) return
    await assignmentStore.remove(props.entry!.id)
  }

  return {
    mode: 'EXTRA',
    start,
    end,
    form: {
      breakMinutes
    },
    comment,
    images,
    isEdit,
    isSaving,
    calculatedHours,
    save,
    remove,
  } satisfies ExtraForm
}