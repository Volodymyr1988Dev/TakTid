import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  getProjectImages,
  getProjectImagesPaginated,
  uploadProjectImages,
  removeProjectImage
} from '../api/ProjectImages.api'

import type { ProjectImage } from '../types/ProjectImage.type'

export const useProjectImageStore = defineStore('projectImages', () => {
  const images = ref<ProjectImage[]>([])
  const loading = ref(false)
  let requestId = 0
  let activeProjectId: string | null = null

  async function load(projectId: string) {
    const currentRequestId = ++requestId
    activeProjectId = projectId
    loading.value = true
    try {
      const { data } = await getProjectImages(projectId)
      //images.value = data
      if (
          currentRequestId !== requestId ||
          activeProjectId !== projectId
        ) {
          return
        }
      images.value = data.map(normalizeImage)
    } catch (error) {
      console.error('Error loading project images:', error)
    } finally {
      //loading.value = false
      if (currentRequestId === requestId) {
        loading.value = false
      }
    }
  }

  async function loadPaginated(
    projectId: string,
    page: number,
    limit: number,
  ) {
    if (activeProjectId !== projectId) {
        requestId++
        activeProjectId = projectId
        images.value = []
      }

    const currentRequestId = ++requestId
    loading.value = true
    try {
      const { data } = await getProjectImagesPaginated(
        projectId,
        page,
        limit,
      )
      if (
          currentRequestId !== requestId ||
          activeProjectId !== projectId
        ) {
          return null //data
        }
      const normalizedImages = data.data.map(normalizeImage);
      if (page === 1) {
        //images.value = data.data
        images.value = normalizedImages;
      } else {
        //images.value.push(...data.data)
        images.value.push(...normalizedImages);
      }

      return data
    } catch (error) {
      console.error('Error loading project images:', error)
      return null
    } finally {
      //loading.value = false
      if (currentRequestId === requestId) {
        loading.value = false
      }
    }
  }

  function normalizeImage(image: ProjectImage): ProjectImage {
    return {
      ...image,
      isLiked: image.isLiked ?? false,
      isBookmarked: image.isBookmarked ?? false,
      commentsCount: image.commentsCount ?? 0,
    };
  }

  async function upload(projectId: string, files: File[]) {
    if (!projectId || files.length === 0) return
    const { data } = await uploadProjectImages(projectId, files)
    //images.value.unshift(...data)
    //images.value.unshift(...data.map(normalizeImage))
    if (activeProjectId === projectId) {
        images.value.unshift(...data.map(normalizeImage))
      }
  }

  function clear(): void {
      requestId++
      activeProjectId = null
      images.value = []
      loading.value = false
    }

  async function remove(imageId: string): Promise<void> {
    await removeProjectImage(imageId)
    images.value = images.value.filter(i => i.id !== imageId)
  }

  return {
    images,
    loading,
    load,
    loadPaginated,
    upload,
    remove,
    clear,
  }
})