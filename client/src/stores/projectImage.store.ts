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
  async function load(projectId: string) {
    loading.value = true
    try {
      const { data } = await getProjectImages(projectId)
      //images.value = data
      images.value = data.map(normalizeImage)
    } finally {
      loading.value = false
    }
  }

  async function loadPaginated(
    projectId: string,
    page: number,
    limit: number,
  ) {
    loading.value = true
    try {
      const { data } = await getProjectImagesPaginated(
        projectId,
        page,
        limit,
      )
      const normalizedImages = data.data.map(normalizeImage);
      if (page === 1) {
        //images.value = data.data
        images.value = normalizedImages;
      } else {
        //images.value.push(...data.data)
        images.value.push(...normalizedImages);
      }

      return data
    } finally {
      loading.value = false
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
    images.value.unshift(...data.map(normalizeImage))
  }

  async function remove(imageId: string) {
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
  }
})