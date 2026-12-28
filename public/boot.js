// Runs before the app, and only matters when the app does not start: it offers
// to clear the stored copy of the app. Saved data is never touched.
(function () {
  var shown = false;
  function clear() {
    var workers = navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(function (list) { return Promise.all(list.map(function (r) { return r.unregister(); })); }) : Promise.resolve();
    var stored = window.caches ? caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k.indexOf("sidequest") === 0; }).map(function (k) { return caches.delete(k); })); }) : Promise.resolve();
    Promise.all([workers, stored]).then(function () { location.reload(); }, function () { location.reload(); });
  }
  function offer() {
    if (shown || window.sqStarted || !document.body) return;
    shown = true;
    var box = document.createElement("div");
    box.id = "boot-recovery";
    box.setAttribute("role", "alert");
    box.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:999;padding:16px;border:2px solid #b5452a;border-radius:14px;background:#fff4ef;color:#5c1f10;font:16px/1.45 system-ui";
    var text = document.createElement("p");
    text.textContent = "SideQuest could not start. Your saved data is still on this device.";
    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "Clear the app cache and reload";
    button.style.cssText = "min-height:44px;padding:8px 16px;border-radius:10px;border:1px solid #173f2c;background:#173f2c;color:#fff;font:700 15px system-ui";
    button.onclick = function () {
      if (navigator.onLine) clear();
      else text.textContent = "Connect to the internet first, or SideQuest cannot load again after clearing.";
    };
    box.appendChild(text);
    box.appendChild(button);
    document.body.appendChild(box);
  }
  // A file of the app that fails to load, or an error before it has started.
  window.addEventListener("error", function (event) {
    var target = event.target;
    var file = target && (target.tagName === "SCRIPT" || (target.tagName === "LINK" && target.rel === "stylesheet"));
    if (!window.sqStarted && (file || event.error)) setTimeout(offer, 0);
  }, true);
  window.addEventListener("load", function () { setTimeout(offer, 15000); });
})();
