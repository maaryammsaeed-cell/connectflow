// Plain serializable shape sent to the browser for a notification document.
export function serializeNotification(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    type: doc.type || "",
    title: doc.title || "",
    body: doc.body || "",
    link: doc.link || "",
    readAt: doc.readAt ? new Date(doc.readAt).toISOString() : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}
