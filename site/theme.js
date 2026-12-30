/* DA v45 (30.12.2026): gespeicherte Wahl Hell/Dunkel vor dem ersten Zeichnen setzen (hell ist Standard) */
try { if (localStorage.getItem('aw_theme') === 'dark') { document.documentElement.dataset.theme = 'dark'; document.querySelector('meta[name=theme-color]').content = '#15171c'; } } catch (e) {}
