/**
 * Parses and extracts a YouTube video ID from various URL formats or raw video IDs.
 * Supports:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtube.com/watch?v=VIDEO_ID&feature=share
 * - https://youtu.be/VIDEO_ID
 * - https://youtu.be/VIDEO_ID?si=xyz
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/v/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://music.youtube.com/watch?v=VIDEO_ID
 * - Direct 11-character video ID (e.g. "J---aiyznGQ")
 */
export function extractYouTubeVideoId(input?: string | null): string {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';

  // Direct 11-char alphanumeric ID with hyphens or underscores
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Regex pattern for extracting YouTube video ID from diverse URL schemes
  const regExp = /(?:youtube(?:-nocookie)?\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i;
  const match = trimmed.match(regExp);

  if (match && match[1]) {
    return match[1];
  }

  return '';
}

/**
 * Returns a standardized YouTube watch URL if valid, or the original trimmed string / empty.
 */
export function formatYouTubeWatchUrl(input?: string | null): string {
  const id = extractYouTubeVideoId(input);
  if (id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }
  return input?.trim() || '';
}

/**
 * Returns a secure YouTube embed URL with performance and modesty flags.
 */
export function getYouTubeEmbedUrl(videoIdOrUrl?: string | null, autoplay?: boolean): string {
  const id = extractYouTubeVideoId(videoIdOrUrl);
  if (!id) return '';
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${autoplay ? '&autoplay=1&mute=1' : ''}`;
}
