import {
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type Ref,
} from 'vue'

import { useProjectImageStore } from '../../../stores/projectImage.store'
import { useProjectReceiptStore } from '../../../stores/projectReceipts'

import type { ProjectImage } from '../../../types/ProjectImage.type'
import type { ProjectReceipt } from '../../../types/projectReceipts.type'
//import { useAppResume } from '../useAppResume'

export function useProjectMedia(
  projectId: Ref<string>,
) {
  const imageStore =
    useProjectImageStore()

  const receiptStore =
    useProjectReceiptStore()

  const showImages = ref(false)
  const showReceipts = ref(false)

  const loaded =
    ref<Set<string>>(new Set())

  const page = ref(1)
  const loadedPages = ref(0)

  const limit = 20

  const hasMore = ref(true)

  const sentinel =
    ref<HTMLElement | null>(null)

  const refreshingMedia = ref(false)

  const receiptsLoaded =
    ref(false)

  const deletingImage =
    ref(false)

  const loadingImages =
    ref(false)

  let observer:
    IntersectionObserver | null = null

  let mediaRequestId = 0
  let receiptsLoadPromise: Promise<void> | null = null

  function onLoad(id: string): void {
    loaded.value.add(id)
  }

  function disconnectObserver(): void {
    observer?.disconnect()
    observer = null
  }

  async function loadImages(): Promise<void> {
    if (
      loadingImages.value ||
      refreshingMedia.value ||
      !hasMore.value ||
      imageStore.loading
    ) {
      return
    }

    const requestId =
      mediaRequestId

    const currentPage =
      page.value

    loadingImages.value = true

    try {
      const result =
        await imageStore.loadPaginated(
          projectId.value,
          currentPage,
          limit,
        )
      

      if (
        requestId !== mediaRequestId
      ) {
        return
      }
      if (!result) {
        return
      }
      loadedPages.value = Math.max(
        loadedPages.value,
        currentPage,
      )
      if (
        result.page >=
        result.lastPage
      ) {
        hasMore.value = false
      } else {
        page.value =
          currentPage + 1
      }
    }
    catch (error) {
      console.error(
        'Failed to load project images:',
        error,
      )
    } finally {
      if (
        requestId === mediaRequestId
      ) {
        loadingImages.value = false
      }
    }
  }


async function refreshImages(): Promise<void> {
    if (
      !showImages.value ||
      refreshingMedia.value ||
      loadingImages.value ||
      imageStore.loading
    ) {
      return
    }
    /*
    const loadedPages = imageStore.images.length
      ? Math.max(
          1,
          Math.ceil(imageStore.images.length / limit),
        )
      : 0

    if (!loadedPages) {
      return
    }*/
    const pagesToRefresh = loadedPages.value

    if (!pagesToRefresh) {
      return
    }
    const requestId = mediaRequestId
    const currentProjectId = projectId.value

    refreshingMedia.value = true

    try {
      //let lastPage = 1
      let lastPage = 0
      let lastPageFromServer = 1

      for (
        let currentPage = 1;
        currentPage <= pagesToRefresh; //loadedPages;
        currentPage++
      ) {
        const result = await imageStore.loadPaginated(
          //projectId.value,
          currentProjectId,
          currentPage,
          limit,
        )
        if (requestId !== mediaRequestId ||
        currentProjectId !== projectId.value) {
          return
        }
        if (!result) {
          return
        }
        lastPage = currentPage
        lastPageFromServer = result.lastPage

        if (currentPage >= result.lastPage) {
          break
        }
      }
      if (requestId !== mediaRequestId ||
      currentProjectId !== projectId.value) {
        return
      }
      loadedPages.value = lastPage
      page.value = lastPage + 1
      hasMore.value = lastPage < lastPageFromServer

      await nextTick()

      if (showImages.value) {
        observeSentinel()
      }
    } catch (error) {
      console.error(
        'Failed to refresh project images:',
        error,
      )
    } finally {
      refreshingMedia.value = false
    }
  }


  function observeSentinel(): void {
    disconnectObserver()

    const element =
      sentinel.value

    if (!element) {
      return
    }

    observer =
      new IntersectionObserver(
        entries => {
          if (
            entries.some(
              entry =>
                entry.isIntersecting,
            )
          ) {
            void loadImages()
          }
        },
        {
          root: null,
          rootMargin: '300px 0px',
          threshold: 0,
        },
      )

    observer.observe(element)
  }

  async function enableImages(): Promise<void> {
    disconnectObserver()

    page.value = 1
    hasMore.value = true

    //imageStore.images = []
    imageStore.clear()

    loaded.value = new Set()

    loadedPages.value = 0

    await loadImages()

    await nextTick()

    if (
      showImages.value
    ) {
      observeSentinel()
    }
  }

  async function loadReceipts(): Promise<void> {
    if (receiptsLoaded.value) {
      return
    }
    if (receiptsLoadPromise) {
      await receiptsLoadPromise
      return
    }
    /*
    if (
      receiptsLoaded.value ||
      receiptStore.loading
    ) {
      return
    }
    */

    const requestId =
      mediaRequestId

    /*await receiptStore.loadPaginated(
      projectId.value,
      1,
      100,
    )

    if (
      requestId !== mediaRequestId
    ) {
      return
    }

    receiptsLoaded.value = true*/

    const request = (async () => {
      try {
        await receiptStore.loadPaginated(
          projectId.value,
          1,
          100,
        )

        if (requestId === mediaRequestId) {
          receiptsLoaded.value = true
        }
      } catch (error) {
        console.error(
          'Failed to load project receipts:',
          error,
        )
      }
    })()

    receiptsLoadPromise = request

    try {
      await request
    } catch (error) {
      console.error(
        'Failed to load project receipts:',
        error,
      )
    } finally {
      if (receiptsLoadPromise === request) {
        receiptsLoadPromise = null
      }
    }
  }


async function refreshReceipts(): Promise<void> {
    if (
      !showReceipts.value ||
      !receiptsLoaded.value ||
      //receiptStore.loading
      receiptsLoadPromise ||
      receiptStore.loadingReceipts
    ) {
      return
    }

    try {
      await receiptStore.loadPaginated(
        projectId.value,
        1,
        100,
      )
      //receiptsLoaded.value = true
    } catch (error) {
      console.error(
        'Failed to refresh project receipts:',
        error,
      )
    }
  }

  async function refreshVisibleMedia(): Promise<void> {
    if (!projectId.value) return
    await Promise.all([
      refreshImages(),
      refreshReceipts(),
      receiptStore.loadCount(projectId.value),
    ])
  }

  //useAppResume(refreshVisibleMedia)

  async function toggleReceipts(): Promise<void> {
    showReceipts.value =
      !showReceipts.value

    if (
      showReceipts.value
    ) {
      await loadReceipts()
    }
  }

  async function resetMedia(): Promise<void> {
    mediaRequestId++

    disconnectObserver()

    showImages.value = false
    showReceipts.value = false

    page.value = 1
    hasMore.value = true

    loadingImages.value = false

    loaded.value = new Set()

    receiptsLoaded.value = false

    //imageStore.images = []
    imageStore.clear()
    receiptStore.receipts = []
    loadedPages.value = 0

    if (projectId.value) {
      await receiptStore.loadCount(
        projectId.value,
      )
    }
  }

  async function uploadReceipts(
    event: Event,
  ): Promise<void> {
    const input =
      event.target as
        | HTMLInputElement
        | null

    const files =
      input?.files

    if (!files?.length) {
      return
    }

    const selectedFiles =
      Array.from(files)

    await receiptStore.upload(
      projectId.value,
      selectedFiles,
    )

    receiptsLoaded.value = false

    //await receiptStore.loadCount(projectId.value)

    if (showReceipts.value) {
      await loadReceipts()
    } else {
      await receiptStore.loadCount(projectId.value)
    }
    if (input) {
      input.value = ''
    }
  }

  async function removeViewerItem(
    item:
      | ProjectImage
      | ProjectReceipt,
    viewerType:
      | 'images'
      | 'receipts',
  ): Promise<void> {
    if (
      viewerType === 'images'
    ) {
      await imageStore.remove(
        item.id,
      )

      loaded.value.delete(
        item.id,
      )

      return
    }

    await receiptStore.remove(
      item.id,
    )

    receiptsLoaded.value = false

    //await receiptStore.loadCount( projectId.value)

    if (showReceipts.value) {
      await loadReceipts()
    } else {
      await receiptStore.loadCount(projectId.value)
    }
  }

  watch(
    showImages,
    async visible => {
      if (!visible) {
        disconnectObserver()
        return
      }

      await enableImages()
    },
  )

  watch(
    projectId,
    async id => {
      if (!id) {
        return
      }

      await resetMedia()
    },
    {
      immediate: true,
    },
  )

  onBeforeUnmount(() => {
    mediaRequestId++
    disconnectObserver()
  })

  return {
    imageStore,
    receiptStore,

    showImages,
    showReceipts,

    loaded,

    page,
    hasMore,

    sentinel,

    receiptsLoaded,

    deletingImage,

    loadingImages,

    onLoad,
    loadImages,
    observeSentinel,

    loadReceipts,
    toggleReceipts,

    uploadReceipts,
    removeViewerItem,

    resetMedia,
    refreshVisibleMedia,
    refreshImages,
    refreshReceipts,
  }
}