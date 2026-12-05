self.addEventListener("push", (event) => {
  let aviso = {};
  try {
    aviso = event.data ? event.data.json() : {};
  } catch {
    aviso = { title: "Casa en orden", body: event.data?.text() || "Hay una novedad." };
  }
  event.waitUntil(
    self.registration.showNotification(aviso.title || "Casa en orden", {
      body: aviso.body || "Hay una novedad.",
      icon: "/favicon.svg",
      badge: "/favicon.svg",
      data: { url: aviso.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(self.clients.openWindow(url));
});
