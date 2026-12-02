const DEPARTMENTS_JSON = JSON.stringify([
  {
    id: "game-science",
    name: "ゲームサイエンス学科",
    floor: "6F",
    status: "やや混雑",
    statusType: "crowded",
    accentColor: "#4169B1",
    current: 1,
    max: 20,
    staffCount: 4,
    shortDesc: "遊び心を形にするゲーム開発＆企画スタジオ",
    catchphrase: "遊び心を形にするゲーム開発＆企画スタジオ",
    description:
      "ゲームエンジンを使ったアクション実装から、プレイヤーを夢中にさせる企画・レベルデザインまで、ゲーム制作の裏側をまるごと体験できます。",
    lectures: [
      {
        title: "Unity 3Dアクションゲーム制作体験",
        duration: "35分",
        desc: "キャラクターの移動やエフェクト、当たり判定を実装して、遊べる3Dミニステージを完成させます。"
      },
      {
        title: "ゲーム企画＆レベルデザイン講座",
        duration: "25分",
        desc: "思わず何度も挑戦したくなるステージ構成やゲームバランスの考え方をヒット作の事例から学びます。"
      },
      {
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
        title: "3DCGキャラクターモデリング体験（7F）",
        duration: "35分",
        desc: "7Fスタジオにて、立体造形ツールを使いながらオリジナルキャラクターの表情やパーツをスカルプト制作します。"
      },
      {
        title: "映像VFX＆ライティング演出講座（8F）",
        duration: "30分",
        desc: "8Fスタジオにて、映画やアニメのような光の質感・カメラワーク・エフェクト合成のテクニックを体験します。"
      },
      {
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
        title: "UI/UXプロトタイプ制作体験",
        duration: "30分",
        desc: "使いやすいスマホアプリの画面構成を考え、デザインツールを使って実際にタップできるプロトタイプを作成します。"
      },
      {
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
        title: "3D CADモデリング基礎体験",
        duration: "30分",
        desc: "寸法や制約を指定しながら、立体パーツを正確に組み上げていく3D CADモデリングの基本操作に挑戦します。"
      },
      {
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
        title: "生成AIアプリ開発ハンズオン",
        duration: "30分",
        desc: "最新のAI APIを使って質問に答えるミニWebアプリを自分の手で動かしながら、AI活用の仕組みを学びます。"
      },
      {
        title: "モダンWebプログラミング体験",
        duration: "25分",
        desc: "先輩学生と一緒にReactとTypeScriptでインタラクティブな画面を組み立てるライブコーディング体験です。"
      },
      {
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