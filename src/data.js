const DEPARTMENTS_JSON = JSON.stringify([
  {
    id: "game-science",
    name: "ゲームサイエンス学科",
    floor: "6F",
    status: "やや混雑",
    statusType: "crowded",
    accentColor: "#4169B1",
    current: 14,
    max: 20,
    staffCount: 4,
    shortDesc: "遊び心を形にするゲーム開発＆企画スタジオ",
    catchphrase: "遊び心を形にするゲーム開発＆企画スタジオ",
    description:
      "ゲームエンジンを使ったアクション実装から、プレイヤーを夢中にさせる企画・レベルデザインまで、ゲーム制作の裏側をまるごと体験できます。",
    lectures: [
      {
        id: "game-science-1",
        title: "Unity 3Dアクションゲーム制作体験",
        duration: "35分",
        desc: "キャラクターの移動やエフェクト、当たり判定を実装して、遊べる3Dミニステージを完成させます。"
      },
      {
        id: "game-science-2",
        title: "ゲーム企画＆レベルデザイン講座",
        duration: "25分",
        desc: "思わず何度も挑戦したくなるステージ構成やゲームバランスの考え方をヒット作の事例から学びます。"
      },
      {
        id: "game-science-3",
        title: "学生制作ゲーム試遊＆技術解説",
        duration: "20分",
        desc: "在校生がチーム制作したオリジナルゲームを実際にプレイしながら、開発のポイントを直接聞くことができます。"
      }
    ]
  },
  {
    id: "cg-specialist",
    name: "CGスペシャリスト学科",
    floor: "7F・8F",
    status: "空き",
    statusType: "open",
    accentColor: "#F68333",
    current: 7,
    max: 20,
    staffCount: 4,
    shortDesc: "7F・8Fの2フロアで極める3DCG・映像VFXの世界",
    catchphrase: "7F・8Fの2フロアで極める3DCG・映像VFXの世界",
    description:
      "7Fのモデリングスタジオと8Fの映像・VFXスタジオの2フロア構成。キャラクター造形からライティング、モーションキャプチャまで本格設備で学べます。",
    lectures: [
      {
        id: "cg-specialist-1",
        title: "3DCGキャラクターモデリング体験（7F）",
        duration: "35分",
        desc: "7Fスタジオにて、立体造形ツールを使いながらオリジナルキャラクターの表情やパーツをスカルプト制作します。"
      },
      {
        id: "cg-specialist-2",
        title: "映像VFX＆ライティング演出講座（8F）",
        duration: "30分",
        desc: "8Fスタジオにて、映画やアニメのような光の質感・カメラワーク・エフェクト合成のテクニックを体験します。"
      },
      {
        id: "cg-specialist-3",
        title: "モーションキャプチャ＆作品上映会（7・8F）",
        duration: "20分",
        desc: "人の動きをリアルタイムに3DCGモデルへ反映する収録実演と、学生制作ハイクオリティ映像の上映を行います。"
      }
    ]
  },
  {
    id: "web-design",
    name: "Webデザイン学科",
    floor: "3F",
    status: "満員",
    statusType: "full",
    accentColor: "#2EB2B4",
    current: 15,
    max: 15,
    staffCount: 3,
    shortDesc: "伝わるUI/UXと魅せるビジュアルでデジタルを彩る",
    catchphrase: "伝わるUI/UXと魅せるビジュアルでデジタルを彩る",
    description:
      "スマホアプリのUI設計からWebサイトの配色・レイアウト・動きの演出まで、ユーザー体験を重視した実践的なデザイン制作を体験できます。",
    lectures: [
      {
        id: "web-design-1",
        title: "UI/UXプロトタイプ制作体験",
        duration: "30分",
        desc: "使いやすいスマホアプリの画面構成を考え、デザインツールを使って実際にタップできるプロトタイプを作成します。"
      },
      {
        id: "web-design-2",
        title: "オリジナルWebページデザイン入門",
        duration: "25分",
        desc: "フォント選びやカラーバランス、トレンドのマイクロインタラクションを取り入れたWebトップページの制作体験です。"
      }
    ]
  },
  {
    id: "cad",
    name: "CAD学科",
    floor: "3F",
    status: "空き",
    statusType: "open",
    accentColor: "#4DB858",
    current: 5,
    max: 15,
    staffCount: 3,
    shortDesc: "精密な3D設計とものづくりのプロフェッショナルへ",
    catchphrase: "精密な3D設計とものづくりのプロフェッショナルへ",
    description:
      "建築・機械分野で使われるプロ仕様のCADソフトと3Dプリンタを使い、アイデアを正確な図面と立体造形へ落とし込む面白さを体感できます。",
    lectures: [
      {
        id: "cad-1",
        title: "3D CADモデリング基礎体験",
        duration: "30分",
        desc: "寸法や制約を指定しながら、立体パーツを正確に組み上げていく3D CADモデリングの基本操作に挑戦します。"
      },
      {
        id: "cad-2",
        title: "3Dプリンタ造形＆図面設計ツアー",
        duration: "25分",
        desc: "CADで作成した設計データから3Dプリンタで実物が出力される工程と、学生の設計ポートフォリオを見学できます。"
      }
    ]
  },
  {
    id: "it",
    name: "IT学科",
    floor: "3F",
    status: "やや混雑",
    statusType: "crowded",
    accentColor: "#522E90",
    current: 16,
    max: 20,
    staffCount: 4,
    shortDesc: "AI・Web・ネットワークで次世代システムを構築",
    catchphrase: "AI・Web・ネットワークで次世代システムを構築",
    description:
      "生成AIの活用からモダンWeb開発、クラウドやネットワーク・セキュリティまで、現場で通用するITエンジニアの技術を実践的に体験できます。",
    lectures: [
      {
        id: "it-1",
        title: "生成AIアプリ開発ハンズオン",
        duration: "30分",
        desc: "最新のAI APIを使って質問に答えるミニWebアプリを自分の手で動かしながら、AI活用の仕組みを学びます。"
      },
      {
        id: "it-2",
        title: "モダンWebプログラミング体験",
        duration: "25分",
        desc: "先輩学生と一緒にReactとTypeScriptでインタラクティブな画面を組み立てるライブコーディング体験です。"
      },
      {
        id: "it-3",
        title: "ネットワーク＆セキュリティ入門",
        duration: "20分",
        desc: "サーバーやWebシステムがどう守られているかを、安全なデモ環境で分かりやすく解説します。"
      }
    ]
  }
]);

// JSON文字列をパースしてアプリから利用する配列を生成
function loadDepartmentsFromJson(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("学科JSONの読み込みに失敗しました:", error);
    return [];
  }
}

const DEPARTMENTS = loadDepartmentsFromJson(DEPARTMENTS_JSON);

// 以下は運営画面用の追加データ・ローカル保存処理。Firestore導入前の開発専用。
// 認証情報は公開される仮の値。実際のパスワードは絶対に入れないこと。
const STAFF_ROOM_CODE = "OC2026";
const ADMIN_ACCOUNTS_JSON = JSON.stringify([
  { email: "admin@school.jp", password: "pass" },
  { email: "teacher@school.jp", password: "teacherpass" }
]);
const ADMIN_ACCOUNTS = JSON.parse(ADMIN_ACCOUNTS_JSON);
const SURVEYS_JSON = JSON.stringify([
  { id: "survey-1", departmentId: "it", departmentName: "IT学科", rating: 5,
    comment: "説明が分かりやすく、プログラミングに興味がわきました。", submittedAt: "2026-11-27T00:30:00Z" },
  { id: "survey-2", departmentId: "it", departmentName: "IT学科", rating: 4,
    comment: "体験時間がもう少し長いとうれしいです。", submittedAt: "2026-11-27T00:15:00Z" }
]);
const SURVEYS = JSON.parse(SURVEYS_JSON);

// HTMLからは <script src="data.js"></script> で先に読み込む。
// DEPARTMENTS / DEPARTMENTS_JSON は既存コードとの互換性のため保持する。
const CampusMock = (() => {
  const STORAGE_KEY = "open-campus:mock-data:v1";
  const listeners = new Set();
  const clone = value => JSON.parse(JSON.stringify(value));
  const initialData = () => ({
    departments: JSON.parse(DEPARTMENTS_JSON), surveys: JSON.parse(SURVEYS_JSON)
  });
  // 混雑度の閾値・表示名・色はここだけで定義する。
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
  function normalize(data) {
    for (const d of data.departments) {
      const { status, statusType, color } = getCongestion(d.current, d.max);
      Object.assign(d, { status, statusType, statusColor: color });
    }
    return data;
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(saved?.departments) && Array.isArray(saved?.surveys)) return normalize(saved);
    } catch (error) { console.warn("仮データの読み込みに失敗しました", error); }
    return normalize(initialData());
  }
  function apply(data) {
    // 配列そのものの参照を維持する（既存のDEPARTMENTS利用コード向け）。
    DEPARTMENTS.splice(0, DEPARTMENTS.length, ...clone(data.departments));
    SURVEYS.splice(0, SURVEYS.length, ...clone(data.surveys));
  }
  function readData() {
    const data = load();
    apply(data);
    return clone(data);
  }
  function writeData(transform) {
    const next = normalize(transform(load()));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    apply(next);
    notify(next);
    return clone(next);
  }
  function notify(data) {
    for (const listener of listeners) listener(clone(data));
  }
  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
  // 既存の参加者画面等で DEPARTMENTS を直接変更した場合に保存する。
  // 複数タブの変更を上書きしないため、通常は writeData の利用を推奨。
  function saveDepartments() {
    const departments = clone(DEPARTMENTS);
    return writeData(data => ({ ...data, departments }));
  }
  
  if (typeof window !== "undefined") {
    readData();
    window.addEventListener("storage", event => {
      if (event.key === STORAGE_KEY || event.key === null) notify(readData());
    });
    window.addEventListener("pageshow", () => notify(readData()));
  }
  return { STORAGE_KEY, readData, writeData, subscribe, saveDepartments, getCongestion,
    staffRoomCode: STAFF_ROOM_CODE, adminAccounts: ADMIN_ACCOUNTS };

})();
// ES Modulesと通常のscriptの両方から利用できる共通窓口。
globalThis.CampusMock = CampusMock;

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