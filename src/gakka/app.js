const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const activeView = document.getElementById("active-view");
const deptListEl = document.getElementById("dept-list");
const headerBadgeEl = document.getElementById("header-active-badge");
const toastEl = document.getElementById("toast");

let selectedDeptId = null;
let activeDeptId = null;
let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2400);
}

// 混雑率（%）に応じたステータスラベル・バッジクラス・ゲージ色を返す
// 59%以下: 空き（緑）, 60〜89%: やや混雑（黄）, 90〜99%：混雑（赤）, 100%: 満員（紫）
function getCongestionInfo(current, max) {
  const percent = max > 0 ? Math.round((current / max) * 100) : 0;

  if (percent >= 100) {
    return {
      percent,
      label: "満員",
      badgeClass: "status-full",
      meterColor: "#8b5cf6"
    };
  }
  if (percent >= 90) {
    return {
      percent,
      label: "混雑",
      badgeClass: "status-busy",
      meterColor: "#f43f5e"
    };
  }
  if (percent >= 60) {
    return {
      percent,
      label: "やや混雑",
      badgeClass: "status-crowded",
      meterColor: "#f59e0b"
    };
  }
  return {
    percent,
    label: "空き",
    badgeClass: "status-open",
    meterColor: "#10b981"
  };
}

function renderLectureCards(container, lectures) {
  container.innerHTML = "";
  container.scrollTop = 0;

  lectures.forEach((lec, idx) => {
    const lecCard = document.createElement("div");
    lecCard.className = "lecture-card";
    lecCard.innerHTML = `
      <div class="lecture-card-top">
        <div class="lecture-title-wrap">
          <span class="lecture-num">${idx + 1}</span>
          <h3 class="lecture-title">${lec.title}</h3>
        </div>
        <span class="duration-pill">🕒 ${lec.duration}</span>
      </div>
      <p class="lecture-desc">${lec.desc}</p>
    `;
    container.appendChild(lecCard);
  });
}

function hideAllViews() {
  listView.classList.add("hidden");
  detailView.classList.add("hidden");
  activeView.classList.add("hidden");
}

function setScrollMode(mode) {
  document.body.classList.toggle("list-locked", mode === "list");
  document.body.classList.toggle("detail-locked", mode === "detail");
}

function renderListView() {
  deptListEl.innerHTML = "";
  deptListEl.scrollTop = 0;

  DEPARTMENTS.forEach((dept) => {
    const congestion = getCongestionInfo(dept.current, dept.max);
    const card = document.createElement("div");
    card.className = "dept-card";
    card.style.setProperty("--card-accent", dept.accentColor);

    card.innerHTML = `
      <div class="dept-card-main">
        <div class="dept-card-top">
          <div class="dept-title-group">
            <span class="dept-name">${dept.name}</span>
            <span class="floor-pill">📍 ${dept.floor}</span>
          </div>
          <span class="status-badge ${congestion.badgeClass}">${congestion.label}</span>
        </div>
        <p class="dept-short-desc">${dept.shortDesc}</p>
        <div class="dept-card-bottom">
          <div class="progress-track">
            <div class="progress-fill" style="width: ${congestion.percent}%; background-color: ${congestion.meterColor};"></div>
          </div>
          <span class="capacity-meta">${dept.current}/${dept.max}名 ・ 講座${dept.lectures.length}件</span>
        </div>
      </div>
    `;

    card.addEventListener("click", () => openDetail(dept.id));
    deptListEl.appendChild(card);
  });
}

function openDetail(deptId) {
  const dept = DEPARTMENTS.find((d) => d.id === deptId);
  if (!dept) return;

  selectedDeptId = dept.id;
  const congestion = getCongestionInfo(dept.current, dept.max);

  document.documentElement.style.setProperty("--accent-color", dept.accentColor);
  document.title = `${dept.name} | Com-Pass`;

  document.getElementById("detail-floor").textContent = `📍 ${dept.floor}`;

  const statusEl = document.getElementById("detail-status");
  statusEl.textContent = congestion.label;
  statusEl.className = `status-badge ${congestion.badgeClass}`;

  document.getElementById("detail-name").textContent = dept.name;
  document.getElementById("detail-catchphrase").textContent = dept.catchphrase;
  document.getElementById("detail-description").textContent = dept.description;
  document.getElementById("detail-staff").textContent = `👥 スタッフ ${dept.staffCount}名体制`;
  document.getElementById("detail-capacity-text").innerHTML =
    `${dept.current} / ${dept.max}名 <span>(${congestion.percent}%)</span>`;

  const progressEl = document.getElementById("detail-progress");
  progressEl.style.width = `${congestion.percent}%`;
  progressEl.style.backgroundColor = congestion.meterColor;

  document.getElementById("detail-lecture-count").textContent = `全 ${dept.lectures.length}件`;
  renderLectureCards(document.getElementById("detail-lectures"), dept.lectures);

  setScrollMode("detail");
  hideAllViews();
  detailView.classList.remove("hidden");
  window.scrollTo(0, 0);
}

function openActiveSession(dept) {
  if (!dept) return;
  const congestion = getCongestionInfo(dept.current, dept.max);

  if (congestion.percent >= 100) {
    showToast(`${dept.name}は現在満員です。スタッフへご相談ください`);
    return;
  }

  activeDeptId = dept.id;

  document.documentElement.style.setProperty("--accent-color", dept.accentColor);
  document.title = `${dept.name}（受講中） | Com-Pass`;

  document.getElementById("active-floor").textContent = `📍 ${dept.floor}`;
  document.getElementById("active-dept-title").textContent = `${dept.name} を体験中`;
  document.getElementById("active-booth-count").textContent =
    `${dept.current} / ${dept.max}名 (${congestion.label})`;

  const activeProgressEl = document.getElementById("active-progress");
  activeProgressEl.style.width = `${congestion.percent}%`;
  activeProgressEl.style.backgroundColor = congestion.meterColor;

  document.getElementById("active-lecture-count").textContent = `${dept.lectures.length}件`;

  renderLectureCards(document.getElementById("active-lectures"), dept.lectures);

  headerBadgeEl.classList.remove("hidden");
  setScrollMode("detail");
  hideAllViews();
  activeView.classList.remove("hidden");
  window.scrollTo(0, 0);
  showToast(`${dept.name}の受講を開始しました`);
}

function finishActiveSession() {
  const dept = DEPARTMENTS.find((d) => d.id === activeDeptId);

  activeDeptId = null;
  selectedDeptId = null;
  headerBadgeEl.classList.add("hidden");
  document.title = "Com-Pass";

  setScrollMode("list");
  hideAllViews();
  listView.classList.remove("hidden");
  deptListEl.scrollTop = 0;

  if (dept) {
    showToast(`${dept.name}の受講を終了しました`);
  } else {
    showToast("受講を終了しました");
  }
}

function backToList() {
  selectedDeptId = null;
  document.title = "Com-Pass";
  setScrollMode("list");
  hideAllViews();
  listView.classList.remove("hidden");
  deptListEl.scrollTop = 0;
}

document.getElementById("back-btn").addEventListener("click", backToList);

document.getElementById("detail-enroll-btn").addEventListener("click", () => {
  const dept = DEPARTMENTS.find((d) => d.id === selectedDeptId);
  openActiveSession(dept);
});

document.getElementById("finish-enroll-btn").addEventListener("click", finishActiveSession);

setScrollMode("list");
renderListView();