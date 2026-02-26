export const createBaseContent = () => ({ blocks: [] });

export const createBlock = ({ type, x = 40, y = 40, width = 280, height = 180, data = {} }) => ({
  id: crypto.randomUUID(),
  type,
  x,
  y,
  width,
  height,
  data
});

export const toYoutubeEmbedUrl = (url) => {
  if (!url) return "";
  const short = url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (short?.[1]) return `https://www.youtube.com/embed/${short[1]}`;

  const long = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (long?.[1]) return `https://www.youtube.com/embed/${long[1]}`;
  return "";
};
