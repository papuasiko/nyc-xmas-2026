const MENU_STORAGE_KEY = "our-holiday-season-menus-v1";
const MENU_SECTIONS = {
  christmasEve: "christmas-eve-items",
  newYearsEve: "new-years-eve-items",
};
const saveStatus = document.querySelector("#menu-save-status");

function readMenus() {
  try {
    const stored = localStorage.getItem(MENU_STORAGE_KEY);
    if (stored === null) return { christmasEve: [""], newYearsEve: [""] };

    const saved = JSON.parse(stored);
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
      return { christmasEve: [""], newYearsEve: [""] };
    }

    return Object.fromEntries(Object.keys(MENU_SECTIONS).map((key) => {
      const items = Array.isArray(saved[key])
        ? saved[key].filter((item) => typeof item === "string")
        : [];
      return [key, items.length ? items : [""]];
    }));
  } catch (error) {
    console.warn("Saved holiday menus could not be read.", error);
    return { christmasEve: [""], newYearsEve: [""] };
  }
}

let menus = readMenus();

function saveMenus() {
  try {
    localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(menus));
    saveStatus.textContent = "Menu changes saved on this browser.";
    return true;
  } catch (error) {
    console.error("Holiday menus could not be saved in this browser.", error);
    saveStatus.textContent = "Could not save menus. Check that browser storage is available.";
    return false;
  }
}

function renderMenu(menuKey) {
  const list = document.querySelector(`#${MENU_SECTIONS[menuKey]}`);
  list.replaceChildren(...menus[menuKey].map((dish, index) => {
    const item = document.createElement("li");
    item.className = "menu-item";

    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 100;
    input.value = dish;
    input.placeholder = "Add a dish, dessert, or drink…";
    input.setAttribute("aria-label", `${menuKey === "christmasEve" ? "Christmas Eve" : "New Year’s Eve"} menu item ${index + 1}`);
    input.addEventListener("input", () => {
      menus[menuKey][index] = input.value;
      saveMenus();
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-menu-item";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", "Remove dish");
    removeButton.addEventListener("click", () => {
      if (menus[menuKey].length > 1) menus[menuKey].splice(index, 1);
      else menus[menuKey][0] = "";
      saveMenus();
      renderMenu(menuKey);
    });

    item.append(input, removeButton);
    return item;
  }));
}

document.querySelectorAll(".add-menu-item").forEach((button) => {
  button.addEventListener("click", () => {
    const menuKey = button.dataset.menu;
    menus[menuKey].push("");
    renderMenu(menuKey);
    document.querySelector(`#${MENU_SECTIONS[menuKey]} li:last-child input`).focus();
  });
});

Object.keys(MENU_SECTIONS).forEach(renderMenu);
