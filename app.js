const STORAGE_KEY = "our-holiday-season-plans-v2";
const START_DATE = new Date(2026, 11, 15);
const DAY_COUNT = 26;
const DEFAULT_PLANS = {
  "2026-12-15": {
    activity: "Parents arrive between 3–4 PM; Bohdan leaves at 11 PM",
    place: "",
  },
  "2026-12-17": {
    activity: "Visit Princeton",
    place: "Avis pickup in Jersey City at 9 AM; return at Newark EWR at 7 PM",
    reservation: "Avis res",
  },
  "2026-12-24": {
    activity: "Cook traditional Christmas Eve dishes",
    place: "At home",
  },
  "2026-12-31": {
    activity: "Cook for New Year’s Eve",
    place: "At home",
  },
  "2027-01-09": {
    activity: "Parents leave at 5:30 PM",
    place: "",
  },
};
const DEFAULT_BACKLOG = [
  "Hong Kong day in Chinatown",
  "See the Rockefeller tree",
  "Julia office visit",
  "Midtown lights",
  "Upper East / West decor exploration",
];
const BACKLOG_VERSION = 1;
const BACKLOG_MIGRATION_ADDITIONS = ["Midtown lights", "Upper East / West decor exploration"];
const BACKLOG_REFERENCES = {
  "Hong Kong day in Chinatown": "https://www.facebook.com/share/r/1EAXWnCw7y/",
  "Midtown lights": "https://www.facebook.com/share/r/1AJqBTTrto/",
};
const WORK_DATES = new Set([
  "2027-01-04",
  "2027-01-05",
  "2027-01-06",
  "2027-01-07",
  "2027-01-08",
]);
const holidays = {
  "2026-12-24": "Christmas Eve",
  "2026-12-25": "Christmas Day",
  "2026-12-31": "New Year’s Eve",
  "2027-01-01": "New Year’s Day",
};
const MENU_CARDS = {
  "2026-12-24": { title: "Christmas Eve menu", href: "menus.html#christmas-eve" },
  "2026-12-31": { title: "New Year’s menu", href: "menus.html#new-years-eve" },
};
const calendarGrid = document.querySelector("#calendar-grid");
const plannedCount = document.querySelector("#planned-count");
const progressFill = document.querySelector("#progress-fill");
const searchInput = document.querySelector("#search-input");
const plannedOnly = document.querySelector("#planned-only");
const emptyResults = document.querySelector("#empty-results");
const backlogList = document.querySelector("#backlog-list");
const backlogCount = document.querySelector("#backlog-count");
const dialog = document.querySelector("#plan-dialog");
const planForm = document.querySelector("#plan-form");
const planInput = document.querySelector("#plan-input");
const placeInput = document.querySelector("#place-input");
const dialogTitle = document.querySelector("#dialog-title");
const dialogDate = document.querySelector("#dialog-date");
const removePlanButton = document.querySelector("#remove-plan");

let plans = readPlans();
let backlog = readBacklog();
let activeDate = null;
const dates = Array.from({ length: DAY_COUNT }, (_, index) => {
  const date = new Date(START_DATE);
  date.setDate(START_DATE.getDate() + index);
  return date;
});

function readPlans() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return { ...DEFAULT_PLANS };
    const saved = JSON.parse(stored);
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? { ...DEFAULT_PLANS, ...saved }
      : { ...DEFAULT_PLANS };
  } catch (error) {
    console.warn("Saved holiday plans could not be read.", error);
    return { ...DEFAULT_PLANS };
  }
}

function readBacklog() {
  if (!Array.isArray(plans.backlog)) return [...DEFAULT_BACKLOG];
  const saved = plans.backlog.filter((idea) => typeof idea === "string");
  if ((plans.backlogVersion || 0) < BACKLOG_VERSION) {
    BACKLOG_MIGRATION_ADDITIONS.forEach((idea) => {
      if (!saved.includes(idea)) saved.push(idea);
    });
    plans.backlog = saved;
    plans.backlogVersion = BACKLOG_VERSION;
  }
  return saved;
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function planFor(date) {
  const key = dateKey(date);
  const defaults = DEFAULT_PLANS[key] || {};
  const saved = plans[key] || {};
  const plan = { ...defaults, ...saved };
  if (defaults.activity && saved.activity && !saved.activity.includes(defaults.activity)) {
    plan.activity = `${defaults.activity}\n${saved.activity}`;
  }
  if (key === "2026-12-17") plan.reservation = "Avis res";
  return plan;
}

function formatDate(date, options) {
  return new Intl.DateTimeFormat("en-US", options).format(date);
}

function renderBacklog() {
  backlogCount.textContent = `${backlog.length} idea${backlog.length === 1 ? "" : "s"} waiting`;
  if (backlog.length === 0) {
    const empty = document.createElement("li");
    empty.className = "backlog-empty";
    empty.textContent = "Every idea has found a day.";
    backlogList.replaceChildren(empty);
    return;
  }

  backlogList.replaceChildren(...backlog.map((idea, index) => {
    const item = document.createElement("li");
    item.className = "backlog-item";

    const label = document.createElement("span");
    label.className = "backlog-idea";
    label.textContent = idea;
    item.append(label);

    if (BACKLOG_REFERENCES[idea]) {
      const reference = document.createElement("a");
      reference.className = "backlog-reference";
      reference.href = BACKLOG_REFERENCES[idea];
      reference.target = "_blank";
      reference.rel = "noopener noreferrer";
      reference.textContent = "Open inspiration ↗";
      item.append(reference);
    }

    const controls = document.createElement("div");
    controls.className = "backlog-controls";

    const dateSelect = document.createElement("select");
    dateSelect.className = "backlog-date";
    dateSelect.required = true;
    dateSelect.setAttribute("aria-label", `Choose a day for ${idea}`);
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose a day";
    dateSelect.append(placeholder, ...dates.map((date) => {
      const option = document.createElement("option");
      option.value = dateKey(date);
      option.textContent = formatDate(date, { month: "short", day: "numeric", year: "numeric" });
      return option;
    }));

    const assignButton = document.createElement("button");
    assignButton.type = "button";
    assignButton.className = "assign-idea";
    assignButton.textContent = "Place on day";
    assignButton.addEventListener("click", () => {
      if (!dateSelect.value) {
        dateSelect.reportValidity();
        dateSelect.focus();
        return;
      }

      const date = dates.find((candidate) => dateKey(candidate) === dateSelect.value);
      if (!date) return;

      const key = dateKey(date);
      const previousPlan = plans[key];
      const hadBacklog = Object.prototype.hasOwnProperty.call(plans, "backlog");
      const previousBacklog = plans.backlog;
      const hadBacklogVersion = Object.prototype.hasOwnProperty.call(plans, "backlogVersion");
      const previousBacklogVersion = plans.backlogVersion;
      const currentActivity = planFor(date).activity?.trim() || "";
      const nextBacklog = backlog.filter((_, backlogIndex) => backlogIndex !== index);
      plans[key] = { ...planFor(date), activity: [currentActivity, idea].filter(Boolean).join("\n") };
      plans.backlog = nextBacklog;
      plans.backlogVersion = BACKLOG_VERSION;

      if (!savePlans()) {
        if (previousPlan === undefined) delete plans[key];
        else plans[key] = previousPlan;
        if (hadBacklog) plans.backlog = previousBacklog;
        else delete plans.backlog;
        if (hadBacklogVersion) plans.backlogVersion = previousBacklogVersion;
        else delete plans.backlogVersion;
        return;
      }

      backlog = nextBacklog;
      renderBacklog();
      renderCalendar();
    });

    controls.append(dateSelect, assignButton);
    item.append(controls);
    return item;
  }));
}

function renderCalendar() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const showPlanned = plannedOnly.checked;
  const visibleDates = dates.filter((date) => {
    const key = dateKey(date);
    const plan = planFor(date);
    const isPlanned = Boolean(plan.activity || plan.place);
    const matchesSearch = !query || `${plan.activity || ""} ${plan.place || ""} ${plan.reservation || ""} ${holidays[key] || ""} ${MENU_CARDS[key]?.title || ""}`
      .toLocaleLowerCase()
      .includes(query);
    return (!showPlanned || isPlanned) && matchesSearch;
  });

  calendarGrid.replaceChildren(...visibleDates.map(createDayCard));
  emptyResults.hidden = visibleDates.length > 0;

  const totalPlanned = dates.filter((date) => {
    const plan = planFor(date);
    return Boolean(plan.activity || plan.place);
  }).length;
  plannedCount.textContent = String(totalPlanned);
  progressFill.style.width = `${(totalPlanned / DAY_COUNT) * 100}%`;
}

function createDayCard(date) {
  const key = dateKey(date);
  const plan = planFor(date);
  const isPlanned = Boolean(plan.activity || plan.place);
  const isWorkday = WORK_DATES.has(key);
  const card = document.createElement("article");
  card.className = `day-card${isPlanned ? " is-planned" : ""}${holidays[key] ? " is-holiday" : ""}${key === "2026-12-17" ? " is-princeton" : ""}${isWorkday ? " is-workday" : ""}`;
  card.setAttribute(
    "aria-label",
    `${formatDate(date, { weekday: "long", month: "long", day: "numeric" })}${isPlanned ? `, ${plan.activity || plan.place}` : ""}${plan.reservation ? `, ${plan.reservation}` : ""}`,
  );

  const meta = document.createElement("div");
  meta.className = "day-meta";
  meta.innerHTML = `<span class="weekday">${formatDate(date, { weekday: "short" })}</span><span class="weekday">${date.getMonth() === 11 ? "DEC" : "JAN"}</span>`;

  const number = document.createElement("div");
  number.className = "date-number";
  number.innerHTML = `<span>${date.getDate()}</span><small>${formatDate(date, { weekday: "long" })}</small>`;

  const holidayLabel = document.createElement("div");
  holidayLabel.className = "holiday-label";
  holidayLabel.textContent = holidays[key] || "";
  card.append(meta, number, holidayLabel);

  if (isWorkday) {
    const workLabel = document.createElement("p");
    workLabel.className = "workday-label";
    workLabel.textContent = "Julia work · TBD";
    card.append(workLabel);
  }

  if (plan.reservation) {
    const reservation = document.createElement("p");
    reservation.className = "reservation-detail";
    reservation.textContent = plan.reservation;
    card.append(reservation);
  }

  if (isPlanned) {
    if (plan.activity) {
      const activity = document.createElement("p");
      activity.className = "card-plan";
      activity.textContent = plan.activity;
      card.append(activity);
    }
    if (plan.place) {
      const place = document.createElement("p");
      place.className = "card-place";
      const pin = document.createElement("span");
      pin.textContent = "⌖";
      pin.setAttribute("aria-hidden", "true");
      place.append(pin, document.createTextNode(plan.place));
      card.append(place);
    }
  } else {
    const empty = document.createElement("p");
    empty.className = "card-empty";
    empty.textContent = "A day ready for a plan…";
    card.append(empty);
  }

  if (MENU_CARDS[key]) {
    const menuLink = document.createElement("a");
    menuLink.className = "menu-card-link";
    menuLink.href = MENU_CARDS[key].href;

    const icon = document.createElement("span");
    icon.className = "menu-link-icon";
    icon.textContent = "✦";
    icon.setAttribute("aria-hidden", "true");

    const copy = document.createElement("span");
    copy.className = "menu-link-copy";
    const title = document.createElement("strong");
    title.textContent = MENU_CARDS[key].title;
    const subtitle = document.createElement("small");
    subtitle.textContent = "Add dishes to the menu";
    copy.append(title, subtitle);

    const arrow = document.createElement("span");
    arrow.className = "menu-link-arrow";
    arrow.textContent = "↗";
    arrow.setAttribute("aria-hidden", "true");

    menuLink.append(icon, copy, arrow);
    card.append(menuLink);
  }

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "edit-plan";
  editButton.innerHTML = `<span>${isPlanned ? "Edit this day" : "Add a plan"}</span><span aria-hidden="true">${isPlanned ? "↗" : "+"}</span>`;
  editButton.addEventListener("click", () => openEditor(date));
  card.append(editButton);
  return card;
}

function openEditor(date) {
  activeDate = dateKey(date);
  const plan = planFor(date);
  dialogTitle.textContent = plan.activity || plan.place ? "Edit your little plan" : "Add a little magic";
  dialogDate.textContent = formatDate(date, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  planInput.value = plan.activity || "";
  placeInput.value = plan.place || "";
  removePlanButton.hidden = !plan.activity && !plan.place;
  dialog.showModal();
  planInput.focus();
}

function savePlans() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return true;
  } catch (error) {
    console.error("Holiday plans could not be saved in this browser.", error);
    window.alert("Your plan couldn’t be saved. Check that browser storage is available and try again.");
    return false;
  }
}

planForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!activeDate) return;
  const activity = planInput.value.trim();
  const place = placeInput.value.trim();
  plans[activeDate] = activity || place
    ? { activity, place }
    : { activity: "", place: "", reservation: "" };
  if (activeDate === "2026-12-17" && (activity || place)) plans[activeDate].reservation = "Avis res";

  if (savePlans()) {
    dialog.close();
    renderCalendar();
  }
});

removePlanButton.addEventListener("click", () => {
  if (!activeDate) return;
  plans[activeDate] = { activity: "", place: "", reservation: "" };
  if (savePlans()) {
    dialog.close();
    renderCalendar();
  }
});

document.querySelector(".close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
searchInput.addEventListener("input", renderCalendar);
plannedOnly.addEventListener("change", renderCalendar);

renderBacklog();
renderCalendar();
