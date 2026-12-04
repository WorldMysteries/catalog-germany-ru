
(function() {
  const root = document.documentElement;
  const progressInner = document.querySelector('.progress-bar-inner');
  
  function setTheme(t) {
    if (t === 'paper' || t === '') {
      root.removeAttribute('data-theme');
      t = 'paper';
    } else {
      root.setAttribute('data-theme', t);
    }
    localStorage.setItem('wm-theme', t);
    document.querySelectorAll('[data-theme-btn]').forEach(b => {
      b.classList.toggle('active', b.dataset.themeBtn === t);
    });
  }
  
  const savedTheme = localStorage.getItem('wm-theme') || 'paper';
  setTheme(savedTheme);
  
  document.querySelectorAll('[data-theme-btn]').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.dataset.themeBtn));
  });
  
  let fontSize = parseInt(localStorage.getItem('wm-font') || '18', 10);
  function applyFont() {
    root.style.fontSize = fontSize + 'px';
    localStorage.setItem('wm-font', fontSize);
  }
  applyFont();
  
  document.getElementById('font-minus')?.addEventListener('click', () => {
    if (fontSize > 14) { fontSize -= 1; applyFont(); }
  });
  document.getElementById('font-plus')?.addEventListener('click', () => {
    if (fontSize < 26) { fontSize += 1; applyFont(); }
  });
  
  function updateProgress() {
    if (!progressInner) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    progressInner.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateProgress);
  updateProgress();
  
  const bookmarkBtn = document.getElementById('bookmark');
  if (bookmarkBtn) {
    const key = 'wm-bookmark-' + location.pathname.split('/').pop();
    bookmarkBtn.addEventListener('click', () => {
      localStorage.setItem(key, window.scrollY);
      bookmarkBtn.textContent = '✓ Закладка';
      setTimeout(() => bookmarkBtn.textContent = 'Закладка', 1500);
    });
    const saved = localStorage.getItem(key);
    if (saved) {
      setTimeout(() => window.scrollTo(0, parseInt(saved, 10)), 150);
    }
  }
})();
