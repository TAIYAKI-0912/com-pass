const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const activeView = document.getElementById("active-view");
const deptListEl = document.getElementById("dept-list");
const headerBadgeEl = document.getElementById("header-active-badge");
const toastEl = document.getElementById("toast");

let DEPARTMENTS = [...DEFAULT_DEPARTMENTS];
let selectedDeptId = null;
let activeDeptId = null;
let toastTimer = null;

function getDb() {
  return window.firebaseDb || null;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2400);
}

// 混雑率（%）に応じたステータスラベル・バッジクラス・ゲージ色を返す（三段階）
// 49%以下: 空き（緑）, 50〜79%: やや混雑（黄）, 80%以上: 混雑（赤）
function getCongestionInfo(current, max) {
  const percent = max > 0 ? Math.round((current / max) * 100) : 0;
  const isFull = max > 0 && current >= max;

  if (percent >= 80) {
    return {
      percent,
      isFull,
      label: "混雑",
      badgeClass: "status-busy",
      meterColor: "#f43f5e"
    };
  }
  if (percent >= 50) {
    return {
      percent,
      isFull,
      label: "やや混雑",
      badgeClass: "status-crowded",
      meterColor: "#f59e0b"
    };
  }
  return {
    percent,
    isFull,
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
        <span class="duration-pill">${lec.duration}</span>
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
            <span class="floor-pill">${dept.floor}</span>
          </div>
          <span class="status-badge ${congestion.badgeClass}">${congestion.label}</span>
        </div>
        <p class="dept-short-desc">${dept.catchphrase}</p>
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

  document.getElementById("detail-floor").textContent = dept.floor;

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

async function syncCountToFirestore(deptId, delta) {
  const db = getDb();
  if (!db || !deptId || !window.firebase?.firestore?.FieldValue) return;
  try {
    await db
      .collection("gakka")
      .doc(deptId)
      .update({
        count: window.firebase.firestore.FieldValue.increment(delta)
      });
  } catch (err) {
    console.warn(`Firestoreのcount更新に失敗しました (${deptId}):`, err);
  }
}

function openActiveSession(dept) {
  if (!dept) return;

  const beforeCongestion = getCongestionInfo(dept.current, dept.max);
  if (beforeCongestion.isFull) {
    showToast(`${dept.name}は現在満員です。スタッフへご相談ください`);
    return;
  }

  // 受講開始で人数を1増やし、最新の混雑状況を再計算
  dept.current += 1;
  activeDeptId = dept.id;
  syncCountToFirestore(dept.id, 1);

  const congestion = getCongestionInfo(dept.current, dept.max);

  document.documentElement.style.setProperty("--accent-color", dept.accentColor);
  document.title = `${dept.name}（受講中） | Com-Pass`;

  document.getElementById("active-floor").textContent = dept.floor;
  document.getElementById("active-dept-title").textContent = `${dept.name} を体験中`;
  document.getElementById("active-booth-count").textContent =
    `${dept.current} / ${dept.max}名 (${congestion.label})`;

  const activeProgressEl = document.getElementById("active-progress");
  activeProgressEl.style.width = `${congestion.percent}%`;
  activeProgressEl.style.backgroundColor = congestion.meterColor;

  document.getElementById("active-lecture-count").textContent = `${dept.lectures.length}件`;

  renderLectureCards(document.getElementById("active-lectures"), dept.lectures);
  renderListView();

  headerBadgeEl.classList.remove("hidden");
  setScrollMode("detail");
  hideAllViews();
  activeView.classList.remove("hidden");
  window.scrollTo(0, 0);
  showToast(`${dept.name}の受講を開始しました`);
}

function finishActiveSession() {
  const dept = DEPARTMENTS.find((d) => d.id === activeDeptId);

  // 受講終了で人数を1減らす（0未満にならないよう制御）
  if (dept && dept.current > 0) {
    dept.current -= 1;
    syncCountToFirestore(dept.id, -1);
  }

  activeDeptId = null;
  selectedDeptId = null;
  headerBadgeEl.classList.add("hidden");
  document.title = "Com-Pass";

  renderListView();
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
  renderListView();
  setScrollMode("list");
  hideAllViews();
  listView.classList.remove("hidden");
  deptListEl.scrollTop = 0;
}

async function loadDepartmentsFromFirestore() {
  const db = getDb();
  if (!db) return;
  try {
    const snapshot = await db.collection("gakka").get();
    const docs = snapshot.docs.map((snap) => ({
      id: snap.id,
      ...snap.data()
    }));

    if (docs.length > 0) {
      DEPARTMENTS = mergeDepartmentsWithFallback(docs, DEFAULT_DEPARTMENTS);
      if (listView && !listView.classList.contains("hidden")) {
        renderListView();
      }
    }
  } catch (err) {
    console.warn("Firestoreからの読み込みに失敗したためdata.jsを使用します:", err);
  }
}

document.getElementById("back-btn").addEventListener("click", backToList);

document.getElementById("detail-enroll-btn").addEventListener("click", () => {
  const dept = DEPARTMENTS.find((d) => d.id === selectedDeptId);
  openActiveSession(dept);
});

document.getElementById("finish-enroll-btn").addEventListener("click", finishActiveSession);

setScrollMode("list");
renderListView();
loadDepartmentsFromFirestore();