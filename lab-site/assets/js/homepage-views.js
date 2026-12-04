async function showHomepageViews() {
  const counter = document.querySelector("[data-homepage-views]");
  try {
    const response = await fetch("/homepage-views.json", { cache: "no-store" });
    if (!response.ok) return;
    const { views } = await response.json();
    if (!Number.isSafeInteger(views) || views < 0) return;
    counter.textContent = `首页浏览次数：${views.toLocaleString("zh-CN")}`;
    counter.hidden = false;
  } catch {
    // Keep the footer clear when the counter is temporarily unavailable.
  }
}

showHomepageViews();
