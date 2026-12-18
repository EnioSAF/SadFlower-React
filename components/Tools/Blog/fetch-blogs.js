const normalizeMedia = (media) => {
  if (!media || media.data) {
    return media;
  }

  return { data: { attributes: media.attributes || media } };
};

const normalizeBlog = (blog) => {
  if (!blog || blog.attributes) {
    return blog;
  }

  const { id, ...attributes } = blog;

  return {
    id,
    attributes: {
      ...attributes,
      FeaturedImage: normalizeMedia(attributes.FeaturedImage),
      Thumbnail: normalizeMedia(attributes.Thumbnail),
    },
  };
};

const fetchBlogs = async (params = {}) => {
  try {
    const request = await fetch(`/api/blogs?${new URLSearchParams(params)}`);
    if (!request.ok) return { data: [], unavailable: true };

    const response = await request.json();
    return {
      ...response,
      data: Array.isArray(response.data) ? response.data.map(normalizeBlog) : [],
    };
  } catch {
    return { data: [], unavailable: true };
  }
};

export default fetchBlogs;
