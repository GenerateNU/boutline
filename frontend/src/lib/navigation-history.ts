const HAS_NAVIGATED_KEY = "app-has-navigated";

// document.referrer and window.history.length don't reflect Next.js's
// client-side (pushState) navigations, so this tracks in-app navigation
// ourselves: true once the user has moved to a second route within this
// browser tab's session, meaning there's an app page to go back to.
function markNavigated() {
  try {
    sessionStorage.setItem(HAS_NAVIGATED_KEY, "true");
  } catch {
    // Storage may be unavailable (private browsing, disabled cookies).
  }
}

function hasNavigatedThisSession() {
  try {
    return sessionStorage.getItem(HAS_NAVIGATED_KEY) === "true";
  } catch {
    return false;
  }
}

export { markNavigated, hasNavigatedThisSession };
