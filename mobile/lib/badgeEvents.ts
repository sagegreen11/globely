type BadgeAwardListener = (slug: string) => void;

const listeners = new Set<BadgeAwardListener>();

export function onBadgeAwarded(listener: BadgeAwardListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitBadgeAwarded(slug: string) {
  for (const listener of listeners) listener(slug);
}
