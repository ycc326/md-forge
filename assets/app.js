const themeButton = document.querySelector('#theme-toggle');
themeButton.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('md-forge-theme', dark ? 'light' : 'dark'); } catch { /* Optional preference. */ }
});

for (const button of document.querySelectorAll('.copy-code')) {
  button.addEventListener('click', async () => {
    const code = button.parentElement.querySelector('code').textContent;
    try {
      await navigator.clipboard.writeText(code);
      button.textContent = '已复制';
      setTimeout(() => { button.textContent = '复制'; }, 1800);
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(button.parentElement.querySelector('code'));
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = '请按 ⌘/Ctrl+C';
    }
  });
}
