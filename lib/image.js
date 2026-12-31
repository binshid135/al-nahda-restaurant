export function picture(m, width = 600) {
  return m?.publicId
    ? m.url.replace(
        "/upload/",
        "/upload/f_auto,q_auto,c_limit,w_" + width + "/",
      )
    : m?.url;
}
