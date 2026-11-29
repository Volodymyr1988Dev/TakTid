import api from './axios';

export function setImageLike(imageId: string) {
  return api.put(
    `/project-images/${imageId}/like`,
  );
}

export function removeImageLike(imageId: string) {
  return api.delete(
    `/project-images/${imageId}/like`,
  );
}

export function setImageBookmark(imageId: string) {
  return api.put(
    `/project-images/${imageId}/bookmark`,
  );
}

export function removeImageBookmark(imageId: string) {
  return api.delete(
    `/project-images/${imageId}/bookmark`,
  );
}

export async function getMyLikedImages(
  page = 1,
  limit = 20,
) {
  return api.get('/project-images/my/likes', {
    params: { page, limit },
  });
}

export async function getMyBookmarkedImages(
  page = 1,
  limit = 20,
) {
  return api.get('/project-images/my/bookmarks', {
    params: { page, limit },
  });
}