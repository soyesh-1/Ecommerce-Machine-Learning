export const fallbackImage =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><rect width='100%' height='100%' fill='#f2f2f2'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='#999' font-family='Arial' font-size='24'>No Image</text></svg>"
  );

export const getImageSrc = (image, baseUrl = 'http://localhost:5005') => {
  if (!image) return fallbackImage;
  if (image.startsWith('data:')) return image;
  if (image.startsWith('http://') || image.startsWith('https://')) return image;
  if (image.startsWith('www.')) return `https://${image}`;
  if (image.startsWith('/')) return `${baseUrl}${image}`;
  return `${baseUrl}/${image}`;
};
