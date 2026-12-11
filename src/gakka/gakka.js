const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const activeView = document.getElementById("active-view");
const deptListEl = document.getElementById("dept-list");
const headerBadgeEl = document.getElementById("header-active-badge");
const toastEl = document.getElementById("toast");

const confirmModalEl = document.getElementById("confirm-modal");
const confirmTitleEl = document.getElementById("confirm-modal-title");
const confirmMessageEl = document.getElementById("confirm-modal-message");
const confirmCancelBtn = document.getElementById("confirm-cancel-btn");
const confirmOkBtn = document.getElementById("confirm-ok-btn");

let DEPARTMENTS = [...DEFAULT_DEPARTMENTS];
let selectedDeptId = null;
let activeDeptId = null;
let toastTimer = null;
let unsubscribeDepartments = null;
let pendingConfirmAction = null;

function setSessionActiveState(isActive) {
  document.body.classList.toggle("session-active", isActive);
}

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

function openConfirmDialog({ title, message, okLabel = "確定する", danger = false, onConfirm }) {
  confirmTitleEl.textContent = title;
  confirmMessageEl.textContent = message;
  confirmOkBtn.textContent = okLabel;
  confirmOkBtn.classList.toggle("danger", danger);
  pendingConfirmAction = onConfirm || null;
  confirmModalEl.classList.remove("hidden");
}

function closeConfirmDialog() {
  confirmModalEl.classList.add("hidden");
  pendingConfirmAction = null;
}

confirmCancelBtn.addEventListener("click", closeConfirmDialog);

confirmModalEl.addEventListener("click", (event) => {
  if (event.target === confirmModalEl) {
    closeConfirmDialog();
  }
});

confirmOkBtn.addEventListener("click", () => {
  const action = pendingConfirmAction;
  closeConfirmDialog();
  if (typeof action === "function") {
    action();
  }
});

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

function renderLectureCards(container, lectures, preserveScroll = false) {
  const prevScrollTop = preserveScroll ? container.scrollTop : 0;
  container.innerHTML = "";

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

  container.scrollTop = preserveScroll ? prevScrollTop : 0;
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

function renderListView(preserveScroll = false) {
  const prevScrollTop = preserveScroll ? deptListEl.scrollTop : 0;
  deptListEl.innerHTML = "";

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

  deptListEl.scrollTop = preserveScroll ? prevScrollTop : 0;
}

function syncDetailViewContent(dept, preserveScroll = false) {
  if (!dept) return;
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
  renderLectureCards(document.getElementById("detail-lectures"), dept.lectures, preserveScroll);
}

function syncActiveViewContent(dept, preserveScroll = false) {
  if (!dept) return;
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
  renderLectureCards(document.getElementById("active-lectures"), dept.lectures, preserveScroll);
}

function refreshVisibleView() {
  if (listView && !listView.classList.contains("hidden")) {
    renderListView(true);
    return;
  }

  if (detailView && !detailView.classList.contains("hidden") && selectedDeptId) {
    const dept = DEPARTMENTS.find((d) => d.id === selectedDeptId);
    syncDetailViewContent(dept, true);
    return;
  }

  if (activeView && !activeView.classList.contains("hidden") && activeDeptId) {
    const dept = DEPARTMENTS.find((d) => d.id === activeDeptId);
    syncActiveViewContent(dept, true);
  }
}

function openDetail(deptId) {
  const dept = DEPARTMENTS.find((d) => d.id === deptId);
  if (!dept) return;

  selectedDeptId = dept.id;
  syncDetailViewContent(dept, false);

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

function startActiveSession(dept) {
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

  syncActiveViewContent(dept, false);
  renderListView(false);

  headerBadgeEl.classList.remove("hidden");
  setSessionActiveState(true);
  setScrollMode("detail");
  hideAllViews();
  activeView.classList.remove("hidden");
  window.scrollTo(0, 0);
  showToast(`${dept.name}の受講を開始しました`);
}

function requestStartActiveSession(dept) {
  if (!dept) return;

  const beforeCongestion = getCongestionInfo(dept.current, dept.max);
  if (beforeCongestion.isFull) {
    showToast(`${dept.name}は現在満員です。スタッフへご相談ください`);
    return;
  }

  openConfirmDialog({
    title: "受講を開始しますか？",
    message: `「${dept.name}」の受講を開始して人数を1名増やします。`,
    okLabel: "受講する",
    danger: false,
    onConfirm: () => startActiveSession(dept)
  });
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
  setSessionActiveState(false);
  document.title = "Com-Pass";

  renderListView(false);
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

function requestFinishActiveSession() {
  const dept = DEPARTMENTS.find((d) => d.id === activeDeptId);
  const deptLabel = dept ? `「${dept.name}」` : "";

  openConfirmDialog({
    title: "受講を終了しますか？",
    message: `${deptLabel}の受講を終了して人数を1名減らします。`,
    okLabel: "終了する",
    danger: true,
    onConfirm: finishActiveSession
  });
}

function backToList() {
  selectedDeptId = null;
  document.title = "Com-Pass";
  renderListView(false);
  setScrollMode("list");
  hideAllViews();
  listView.classList.remove("hidden");
  deptListEl.scrollTop = 0;
}

function subscribeDepartmentsFromFirestore() {
  const db = getDb();
  if (!db) return;

  if (typeof unsubscribeDepartments === "function") {
    unsubscribeDepartments();
    unsubscribeDepartments = null;
  }

  unsubscribeDepartments = db.collection("gakka").onSnapshot(
    (snapshot) => {
      const docs = snapshot.docs.map((snap) => ({
        id: snap.id,
        ...snap.data()
      }));

      if (docs.length > 0) {
        DEPARTMENTS = mergeDepartmentsWithFallback(docs, DEFAULT_DEPARTMENTS);
      } else {
        DEPARTMENTS = DEFAULT_DEPARTMENTS.map((d) => ({
          ...d,
          lectures: [...d.lectures]
        }));
      }

      refreshVisibleView();
    },
    (err) => {
      console.warn("Firestoreのリアルタイム監視に失敗したためdata.jsを使用します:", err);
    }
  );
}

document.getElementById("back-btn").addEventListener("click", backToList);

document.getElementById("detail-enroll-btn").addEventListener("click", () => {
  const dept = DEPARTMENTS.find((d) => d.id === selectedDeptId);
  requestStartActiveSession(dept);
});

document.getElementById("finish-enroll-btn").addEventListener("click", requestFinishActiveSession);

setSessionActiveState(false);
setScrollMode("list");
renderListView(false);

const initialDeptId = new URLSearchParams(window.location.search).get("dept");
if (initialDeptId && DEPARTMENTS.some((d) => d.id === initialDeptId)) {
  openDetail(initialDeptId);
}

subscribeDepartmentsFromFirestore();