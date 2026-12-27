const tabs = document.querySelectorAll(".tabs button");
tabs.forEach((tab) =>
  tab.addEventListener("click", () =>
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-pressed", on);
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    })));

const cat = document.querySelector(".cat");
cat.addEventListener("click", () => cat.setAttribute("aria-pressed", cat.getAttribute("aria-pressed") !== "true"));
