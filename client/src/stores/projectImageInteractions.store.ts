import type { ProjectImage } from '../types/ProjectImage.type';
import { setImageLike, removeImageLike, setImageBookmark, removeImageBookmark } from '../api/ProjectImageInteractions.api';

export async function toggleLike(image: ProjectImage) {
  const previous = image.isLiked;

  image.isLiked = !previous;

  try {
    if (image.isLiked) {
      await setImageLike(image.id);
    } else {
      await removeImageLike(image.id);
    }
  } catch (error) {
    image.isLiked = previous;
    throw error;
  }
}

export async function toggleBookmark(image: ProjectImage) {
  const previous = image.isBookmarked;

  image.isBookmarked = !previous;

  try {
    if (image.isBookmarked) {
      await setImageBookmark(image.id);
    } else {
      await removeImageBookmark(image.id);
    }
  } catch (error) {
    image.isBookmarked = previous;
    throw error;
  }
}