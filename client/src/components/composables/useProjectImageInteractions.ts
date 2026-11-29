
import { ref } from 'vue';

import type { ProjectImage } from '../../types/ProjectImage.type';

import {
  setImageLike,
  removeImageLike,
  setImageBookmark,
  removeImageBookmark,
} from '../../api/ProjectImageInteractions.api';

type InteractionType = 'like' | 'bookmark';

const busyInteractions = ref(new Set<string>());

function getInteractionKey(
  imageId: string,
  type: InteractionType,
) {
  return `${imageId}:${type}`;
}

function isInteractionBusy(
  imageId: string,
  type: InteractionType,
) {
  return busyInteractions.value.has(
    getInteractionKey(imageId, type),
  );
}

async function runInteraction(
  image: ProjectImage,
  type: InteractionType,
) {
  const key = getInteractionKey(image.id, type);

  // Захист від подвійного кліку.
  if (busyInteractions.value.has(key)) {
    return;
  }

  busyInteractions.value = new Set([
    ...busyInteractions.value,
    key,
  ]);

  const property =
    type === 'like' ? 'isLiked' : 'isBookmarked';

  const previous = Boolean(image[property]);
  const next = !previous;

  // Оптимістично змінюємо стан.
  image[property] = next;

  try {
    if (type === 'like') {
      if (next) {
        await setImageLike(image.id);
      } else {
        await removeImageLike(image.id);
      }
    } else {
      if (next) {
        await setImageBookmark(image.id);
      } else {
        await removeImageBookmark(image.id);
      }
    }
  } catch (error) {
    // Якщо сервер повернув помилку —
    // повертаємо попередній стан.
    image[property] = previous;

    console.error(
      `Failed to update image ${type}:`,
      error,
    );

    throw error;
  } finally {
    const updated = new Set(busyInteractions.value);
    updated.delete(key);
    busyInteractions.value = updated;
  }
}

export function useProjectImageInteractions() {
  return {
    toggleLike: (image: ProjectImage) =>
      runInteraction(image, 'like'),

    toggleBookmark: (image: ProjectImage) =>
      runInteraction(image, 'bookmark'),

    isInteractionBusy,
  };
}