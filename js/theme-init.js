/**
 * Synchronous Theme Bootstrapper
 *
 * Loaded directly in <head> before stylesheets paint so the saved or default
 * dark backdrop is applied immediately without a light/dark flicker.
 */
(function initTheme() {
  var STORAGE_KEY = "ob-theme";
  var DEFAULT_THEME = "dark";
  var theme = DEFAULT_THEME;

  try {
    var saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      theme = saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }

  document.documentElement.dataset.theme = theme;

  var themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute("content", theme === "light" ? "#f8faf9" : "#14171a");
  }
})();
