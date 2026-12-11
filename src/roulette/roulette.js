(function () {
  'use strict';

  var SPIN_DURATION_MS = 4050;

  // 学科マスタ（人数・定員は Firestore の gakka コレクションから取得）
  var departments = [
    { id: 'it', name: 'IT学科', building: '3F', color: '#522E90', capacity: 0, currentCount: 0 },
    { id: 'cad', name: 'CAD学科', building: '3F', color: '#4DB858', capacity: 0, currentCount: 0 },
    { id: 'web', name: 'WEBデザイン学科', building: '3F', color: '#2EB2B4', capacity: 0, currentCount: 0 },
    { id: 'game', name: 'ゲーム学科', building: '6F', color: '#4169B1', capacity: 0, currentCount: 0 },
    { id: 'cg', name: 'CG学科', building: '7F', color: '#F68333', capacity: 0, currentCount: 0 },
  ];

  var rotation = 0;
  var isSpinning = false;
  var selectedDept = null;
  var spinTimerId = null;

  // --- 混雑度計算（gakka.js と同じ閾値：50% / 80%） ---
  function getCongestionInfo(dept) {
    var capacity = Math.max(0, Number(dept.capacity) || 0);
    var current = Math.max(0, Number(dept.currentCount) || 0);
    var level = 'low';

    if (capacity <= 0 && current <= 0) {
      level = 'none';
    } else {
      var percentage =
        capacity <= 0 || current >= capacity
          ? 100
          : Math.min(99, Math.max(0, Math.round((current / capacity) * 100)));
      if (percentage >= 80) {
        level = 'crowded';
      } else if (percentage >= 50) {
        level = 'moderate';
      }
    }

    return { capacity: capacity, level: level };
  }

  // --- レンダリング（HTML要素の表示切替と文字・色更新のみ） ---
  function renderResultCard() {
    var card = document.getElementById('result-card');
    var placeholderEl = document.getElementById('result-placeholder');
    var spinningEl = document.getElementById('result-spinning');
    var resultMainEl = document.getElementById('result-main');
    var detailBtnEl = document.getElementById('result-detail-btn');
    if (!card || !placeholderEl || !spinningEl || !resultMainEl || !detailBtnEl) {
      return;
    }

    var showResult = Boolean(selectedDept && !isSpinning);
    card.classList.toggle('is-result', showResult);
    placeholderEl.hidden = isSpinning || showResult;
    spinningEl.hidden = !isSpinning;
    resultMainEl.hidden = !showResult;
    detailBtnEl.hidden = !showResult;

    if (showResult) {
      document.getElementById('result-accent').style.backgroundColor = selectedDept.color;
      document.getElementById('result-building-text').textContent = selectedDept.building;
      document.getElementById('result-dept-name').textContent = selectedDept.name;
      return;
    }

    if (!isSpinning) {
      var isAllNone = departments.every(function (d) {
        return getCongestionInfo(d).level === 'none';
      });
      placeholderEl.textContent = isAllNone
        ? '混雑状況のデータを取得中です'
        : '下のボタンでルーレットを開始';
    }
  }

  function renderSpinButton() {
    var btn = document.getElementById('spin-btn');
    var label = document.getElementById('spin-btn-label');
    if (!btn || !label) {
      return;
    }

    btn.disabled = isSpinning || getEligibleIndices().length === 0;
    btn.classList.toggle('is-spinning', isSpinning);
    label.textContent = isSpinning ? '抽選中...' : 'ルーレットを回す';
  }

  function renderAll() {
    renderResultCard();
    renderSpinButton();
  }

  // --- 抽選処理 ---
  function getEligibleIndices() {
    var low = [];
    var moderate = [];
    var crowded = [];

    departments.forEach(function (dept, idx) {
      var info = getCongestionInfo(dept);
      if (info.level === 'low') {
        low.push(idx);
      } else if (info.level === 'moderate') {
        moderate.push(idx);
      } else if (info.level === 'crowded') {
        crowded.push({ idx: idx, remaining: info.capacity - Math.max(0, Number(dept.currentCount) || 0) });
      }
    });

    if (low.length > 0) {
      return low;
    }
    if (moderate.length > 0) {
      return moderate;
    }
    if (crowded.length === 0) {
      return [];
    }

    var maxRemaining = Math.max.apply(null, crowded.map(function (c) { return c.remaining; }));
    return crowded.filter(function (c) { return c.remaining === maxRemaining; }).map(function (c) { return c.idx; });
  }

  function spin() {
    var candidates = getEligibleIndices();
    if (isSpinning || candidates.length === 0) {
      return;
    }

    var pickedIndex = candidates[Math.floor(Math.random() * candidates.length)];
    var pickedDept = departments[pickedIndex];
    var step = 360 / departments.length;
    var targetMidAngle = (pickedIndex + 0.5) * step;
    var jitter = (Math.random() - 0.5) * step * 0.5;
    var desiredMod = (((360 - targetMidAngle + jitter) % 360) + 360) % 360;
    var currentMod = ((rotation % 360) + 360) % 360;
    rotation += 5 * 360 + ((desiredMod - currentMod + 360) % 360);

    isSpinning = true;
    selectedDept = null;

    var svg = document.getElementById('roulette-wheel-svg');
    if (svg) {
      svg.style.transition = 'transform 4s cubic-bezier(0.15, 0.85, 0.2, 1)';
      svg.style.transform = 'rotate(' + rotation + 'deg)';
    }
    renderAll();

    if (spinTimerId !== null) {
      window.clearTimeout(spinTimerId);
    }
    spinTimerId = window.setTimeout(function () {
      isSpinning = false;
      selectedDept = pickedDept;
      spinTimerId = null;
      renderAll();
    }, SPIN_DURATION_MS);
  }

  function toNonNegativeNumber(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    var num = Number(value);
    if (!Number.isFinite(num)) {
      return null;
    }
    return Math.max(0, num);
  }

  // --- 初期化・Firestore 連携 ---
  function init() {
    renderAll();

    var spinBtn = document.getElementById('spin-btn');
    if (spinBtn) {
      spinBtn.addEventListener('click', spin);
    }

    var detailBtn = document.getElementById('result-detail-btn');
    if (detailBtn) {
      detailBtn.addEventListener('click', function () {
        if (!selectedDept) {
          return;
        }
        window.location.href = '../gakka/gakka.html?dept=' + encodeURIComponent(selectedDept.id);
      });
    }

    var db = window.firebaseDb;
    if (!db || typeof db.collection !== 'function') {
      console.warn('Firestore が初期化されていないため 0/0 で表示します。');
      return;
    }

    var deptById = {};
    departments.forEach(function (d) { deptById[d.id] = d; });

    var unsubscribe = db.collection('gakka').onSnapshot(
      function (snapshot) {
        var hasChanges = false;
        snapshot.forEach(function (doc) {
          var dept = deptById[doc.id];
          var data = doc.data();
          if (!dept || !data) {
            return;
          }
          var count = toNonNegativeNumber(data.count);
          var capa = toNonNegativeNumber(data.capa);
          if (count !== null && dept.currentCount !== count) {
            dept.currentCount = count;
            hasChanges = true;
          }
          if (capa !== null && dept.capacity !== capa) {
            dept.capacity = capa;
            hasChanges = true;
          }
        });
        if (hasChanges) {
          renderAll();
        }
      },
      function (error) {
        console.error('Firestore からのデータ取得に失敗しました:', error);
      },
    );

    window.addEventListener('beforeunload', function () {
      if (spinTimerId !== null) {
        window.clearTimeout(spinTimerId);
      }
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
