(function () {
  var r = document.documentElement;
  try {
    var t = localStorage.getItem("eg-theme");
    r.dataset.theme = t || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    r.style.setProperty("--fs", (localStorage.getItem("eg-size") || 19) + "px");
  } catch (e) { r.dataset.theme = "light"; }
})();
