/* Applies the visitor's motion and transparency choices before the first paint. Stored only in this browser. */
{
  const d = document.documentElement;
  const sys = (q) => {
    try {
      return matchMedia(q).matches;
    } catch (e) {
      return false;
    }
  };
  let motion = null;
  let glass = null;
  try {
    motion = localStorage.getItem("naqa.motion");
    glass = localStorage.getItem("naqa.glass");
  } catch (e) {}
  d.dataset.motion = motion || (sys("(prefers-reduced-motion: reduce)") ? "reduce" : "full");
  d.dataset.glass = glass || (sys("(prefers-reduced-transparency: reduce)") ? "solid" : "glass");
}
