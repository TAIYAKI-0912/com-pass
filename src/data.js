const DEPARTMENTS_JSON = JSON.stringify([
  {
    id: "game",
    name: "ゲームサイエンス学科",
    floor: "6",
    accentColor: "#2E4E87",
    count: 18,
    capa: 20,
    staffCount: 4,
    catchphrase: "遊び心を形にするゲーム開発＆企画スタジオ",
    description:
      "ゲームエンジンを使ったアクション実装から、プレイヤーを夢中にさせる企画・レベルデザインまで、ゲーム制作の裏側をまるごと体験できます。",
    course: [
      "Unity 3Dアクションゲーム制作体験",
      "ゲーム企画＆レベルデザイン講座",
      "学生制作ゲーム試遊＆技術解説"
    ],
    course_text: [
      "キャラクターの移動やエフェクト、当たり判定を実装して、遊べる3Dミニステージを完成させます。",
      "思わず何度も挑戦したくなるステージ構成やゲームバランスの考え方をヒット作の事例から学びます。",
      "在校生がチーム制作したオリジナルゲームを実際にプレイしながら、開発のポイントを直接聞くことができます。"
    ],
    durations: ["35分", "25分", "20分"]
  },
  {
    id: "cg",
    name: "CGスペシャリスト学科",
    floor: "7・8",
    accentColor: "#C96218",
    count: 7,
    capa: 20,
    staffCount: 4,
    catchphrase: "7F・8Fの2フロアで極める3DCG・映像VFXの世界",
    description:
      "7Fのモデリングスタジオと8Fの映像・VFXスタジオの2フロア構成。キャラクター造形からライティング、モーションキャプチャまで本格設備で学べます。",
    course: [
      "3DCGキャラクターモデリング体験（7F）",
      "映像VFX＆ライティング演出講座（8F）",
      "モーションキャプチャ＆作品上映会（7・8F）"
    ],
    course_text: [
      "7Fスタジオにて、立体造形ツールを使いながらオリジナルキャラクターの表情やパーツをスカルプト制作します。",
      "8Fスタジオにて、映画やアニメのような光の質感・カメラワーク・エフェクト合成のテクニックを体験します。",
      "人の動きをリアルタイムに3DCGモデルへ反映する収録実演と、学生制作ハイクオリティ映像の上映を行います。"
    ],
    durations: ["35分", "30分", "20分"]
  },
  {
    id: "web",
    name: "Webデザイン学科",
    floor: "3",
    accentColor: "#1E8587",
    count: 5,
    capa: 15,
    staffCount: 3,
    catchphrase: "伝わるUI/UXと魅せるビジュアルでデジタルを彩る",
    description:
      "スマホアプリのUI設計からWebサイトの配色・レイアウト・動きの演出まで、ユーザー体験を重視した実践的なデザイン制作を体験できます。",
    course: [
      "UI/UXプロトタイプ制作体験",
      "オリジナルWebページデザイン入門"
    ],
    course_text: [
      "使いやすいスマホアプリの画面構成を考え、デザインツールを使って実際にタップできるプロトタイプを作成します。",
      "フォント選びやカラーバランス、トレンドのマイクロインタラクションを取り入れたWebトップページの制作体験です。"
    ],
    durations: ["30分", "25分"]
  },
  {
    id: "cad",
    name: "CAD学科",
    floor: "3",
    accentColor: "#348A3D",
    count: 8,
    capa: 15,
    staffCount: 3,
    catchphrase: "精密な3D設計とものづくりのプロフェッショナルへ",
    description:
      "建築・機械分野で使われるプロ仕様のCADソフトと3Dプリンタを使い、アイデアを正確な図面と立体造形へ落とし込む面白さを体感できます。",
    course: [
      "3D CADモデリング基礎体験",
      "3Dプリンタ造形＆図面設計ツアー"
    ],
    course_text: [
      "寸法や制約を指定しながら、立体パーツを正確に組み上げていく3D CADモデリングの基本操作に挑戦します。",
      "CADで作成した設計データから3Dプリンタで実物が出力される工程と、学生の設計ポートフォリオを見学できます。"
    ],
    durations: ["30分", "25分"]
  },
  {
    id: "it",
    name: "IT学科",
    floor: "3",
    accentColor: "#3B1E6B",
    count: 20,
    capa: 20,
    staffCount: 4,
    catchphrase: "AI・Web・ネットワークで次世代システムを構築",
    description:
      "生成AIの活用からモダンWeb開発、クラウドやネットワーク・セキュリティまで、現場で通用するITエンジニアの技術を実践的に体験できます。",
    course: [
      "生成AIアプリ開発ハンズオン",
      "モダンWebプログラミング体験",
      "ネットワーク＆セキュリティ入門"
    ],
    course_text: [
      "最新のAI APIを使って質問に答えるミニWebアプリを自分の手で動かしながら、AI活用の仕組みを学びます。",
      "先輩学生と一緒にReactとTypeScriptでインタラクティブな画面を組み立てるライブコーディング体験です。",
      "サーバーやWebシステムがどう守られているかを、安全なデモ環境で分かりやすく解説します。"
    ],
    durations: ["30分", "25分", "20分"]
  }
]);

function formatFloorLabel(rawFloor) {
  const text = String(rawFloor ?? "").trim();
  if (!text) return "";
  return text.endsWith("F") ? text : `${text}F`;
}

function resolveDepartmentName(rawName, fallbackName = "") {
  if (Array.isArray(rawName)) {
    const firstValid = rawName.find((v) => typeof v === "string" && v.trim() !== "");
    return firstValid ? firstValid.trim() : fallbackName;
  }
  if (typeof rawName === "string" && rawName.trim() !== "") {
    return rawName.trim();
  }
  return fallbackName;
}

function buildLectures(titles, texts, durations, fallbackLectures = []) {
  // 空配列は「講座なし」。未設定とは区別する。
  const safeTitles = Array.isArray(titles) ? titles : null;
  const safeTexts = Array.isArray(texts) ? texts : null;
  const safeDurations = Array.isArray(durations) ? durations : null;
  const len = safeTitles ? safeTitles.length : safeTexts ? safeTexts.length : fallbackLectures.length;
  return Array.from({ length: len }, (_, idx) => {
    const fallback = fallbackLectures[idx] ?? {};
    return {
      title: safeTitles?.[idx] ?? fallback.title ?? `講座 ${idx + 1}`,
      duration: safeDurations?.[idx] ?? fallback.duration ?? "30分",
      desc: safeTexts?.[idx] ?? fallback.desc ?? ""
    };
  });
}

function normalizeDepartmentItem(item, index = 0, fallbackItem = null) {
  const base = fallbackItem ?? {};
  const lectures = buildLectures(
    item.course,
    item.course_text,
    item.durations ?? base.durations,
    base.lectures ?? []
  );

  const rawFloor = item.floor ?? base.floor ?? "";

  return {
    id: item.id ?? base.id ?? `dept-${index + 1}`,
    name: resolveDepartmentName(item.name, base.name ?? ""),
    floor: formatFloorLabel(rawFloor),
    accentColor: item.accentColor ?? base.accentColor ?? "#2E4E87",
    current: Number(item.count ?? item.current ?? base.current ?? 0),
    max: Number(item.capa ?? item.max ?? base.max ?? 0),
    staffCount: Number(item.staffCount ?? base.staffCount ?? 3),
    catchphrase: item.catchphrase ?? base.catchphrase ?? "",
    description: item.description ?? base.description ?? "",
    lectures
  };
}

// JSON文字列をパースしてアプリから利用する配列を生成
function loadDepartmentsFromJson(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, index) => normalizeDepartmentItem(item, index));
  } catch (error) {
    console.error("学科JSONの読み込みに失敗しました:", error);
    return [];
  }
}

const DEFAULT_DEPARTMENTS = loadDepartmentsFromJson(DEPARTMENTS_JSON);

// Firestoreのドキュメント群をdata.jsのデフォルトデータとマージして正規化
function mergeDepartmentsWithFallback(firestoreDocs, fallbackList = DEFAULT_DEPARTMENTS) {
  const fallbackMap = new Map(fallbackList.map((d) => [d.id, d]));
  const docMap = new Map(firestoreDocs.map((d) => [d.id, d]));

  const merged = [];

  // 1. data.jsの並び順をベースに、Firestoreにあるものだけ上書き
  fallbackList.forEach((fb, index) => {
    const fsDoc = docMap.get(fb.id);
    if (fsDoc) {
      merged.push(normalizeDepartmentItem({ ...fsDoc, id: fb.id }, index, fb));
    } else {
      merged.push({ ...fb, lectures: [...fb.lectures] });
    }
  });

  // 2. Firestoreにだけ存在する追加ドキュメントがあれば末尾に追加
  firestoreDocs.forEach((fsDoc, index) => {
    if (!fallbackMap.has(fsDoc.id)) {
      merged.push(normalizeDepartmentItem(fsDoc, merged.length + index, null));
    }
  });

  return merged;
}

// 運営画面用の互換窓口。上の共有関数・DEFAULT_DEPARTMENTS は維持する。
const CampusMock = (() => {
  const congestionLevels = [
    { threshold: 1, statusType: "full", status: "満員", color: "#a21caf", background: "#fae8ff", border: "#f0abfc" },
    { threshold: 0.9, statusType: "busy", status: "混雑", color: "#dc2626", background: "#fef2f2", border: "#fca5a5" },
    { threshold: 0.6, statusType: "crowded", status: "やや混雑", color: "#c2410c", background: "#fff7ed", border: "#fdba74" },
    { threshold: 0, statusType: "open", status: "空き", color: "#047857", background: "#ecfdf5", border: "#a7f3d0" }
  ];
  function getCongestion(current, max) {
    const ratio = max > 0 ? Math.max(0, current / max) : 1;
    const { threshold, ...level } = congestionLevels.find(item => ratio >= item.threshold) ?? congestionLevels[3];
    return { ...level, ratio, percentage: Math.min(100, Math.max(0, Math.floor(ratio * 100))) };
  }
  return { getCongestion, staffRoomCode: "OC2026" };
})();
globalThis.CampusMock = CampusMock;
globalThis.CampusDefaults = { departments: DEFAULT_DEPARTMENTS, normalizeDepartmentItem, mergeDepartmentsWithFallback };

function generateUUID() {
    if (typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }

    const bytes = crypto.getRandomValues(new Uint8Array(16));

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, byte =>
        byte.toString(16).padStart(2, "0")
    ).join("");

    return [
        hex.slice(0, 8),
        hex.slice(8, 12),
        hex.slice(12, 16),
        hex.slice(16, 20),
        hex.slice(20)
    ].join("-");
}
