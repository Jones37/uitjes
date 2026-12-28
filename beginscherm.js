// Een iPhone neemt zonder manifest het hele adres over in de snelkoppeling, dus ook de eigen link. Daarom krijgt alleen de rest een manifest.
if (!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
  const l = document.createElement("link"); l.rel = "manifest"; l.href = "app.webmanifest"; document.head.append(l);
}
