# Com-Pass — 運営担当用（標準HTML/CSS/JS）

## 起動

1. ZIPを展開し、VSCodeで `open-campus-operations` フォルダを開く。
2. VSCode拡張機能 Live Server を入れ、`index.html` を右クリック → **Open with Live Server**。
   Pythonが利用できる場合は、ターミナルで `python -m http.server 5500` を実行し、`http://localhost:5500/` を開いてもよい。
3. npm install、Node.js、Firebaseの権限は不要。ES Modulesを使うため、HTMLをダブルクリックする file:// 起動には対応しない。

## 画面

| ファイル | 用途 | 対応JS |
|---|---|---|
| login.html | スタッフログイン | js/pages/login.js |
| admin-login.html | 管理者ログイン | js/pages/admin-login.js |
| staff.html | 参加人数の調整 | js/pages/staff.js |
| admin.html | 講座管理、人数・定員、アンケート閲覧、ルームコード、管理者管理 | js/pages/admin.js |
| map.html | 他担当との統合用の仮ページ | js/pages/map-placeholder.js |

参加者画面、ルーレット、実際のマップは担当範囲外のため含まない。マップURLは `js/config.js` の `MAP_URL` で指定する。統合後は仮マップとそのJSを削除してよい。

## 開発用ログイン（画面には表示しない）

- スタッフ: `OC2026`（`login.html?code=OC2026` で入力済みの状態になる）
- 学生管理者: `admin@school.jp` / `pass`
- 教員管理者: `teacher@school.jp` / `teacherpass`

セッションは sessionStorage、管理者一覧・ルームコードは localStorage の `open-campus:mock-auth:v2`、講座・人数・アンケートは localStorage に保存。リロードでも維持される。同一オリジンの別タブには更新を通知するが、別端末・別ブラウザとの同期はしない。データをリセットする場合はブラウザの開発者ツールで `open-campus:mock-data:v1`（学科等）、`open-campus:mock-auth:v2`（管理者等）を削除し、ログアウト・再読み込みする。旧セッションは引き継がない。

## 仕様

- スタッフは参加人数のみ ±1 操作可能。スタッフ数、講座情報は変更不可。
- 管理者は参加人数・スタッフ数を変更し、講座を追加・編集・削除し、アンケートを閲覧できる。
- 元のモックアップと同じ学科（ブース）単位で人数を集計。定員は共有データの `max` を使用し、管理者がスタッフ数を変更した場合のみスタッフ数×5に更新する。混雑度60%以上で「やや混雑」(橙)、90%以上で「混雑」(赤)、100%以上で「満員」(赤紫)。60%未満は「空き」(緑)。スタッフ数は1〜20、手動調整の参加人数は0〜999。超過人数も計上可能。
- 講座データは学科内に複数保持。個別講座ごとの人数が必要なら、チームでデータモデルを見直すこと。

## ファイル構造とFirebase接続

- `css/style.css`: 共通スタイル。
- `js/auth/mockAuth.js`: 仮認証、セッション、ルームコード。
- `data.js`: チーム共通の学科・講座・人数、仮アカウント、架空アンケート、ローカル保存処理。HTMLと同じ階層。
- `js/data/mockRepository.js`: ローカル保存・取得・変更通知。
- `js/data/campus.js`: UIが利用するデータ操作とロール検証。参加開始・終了、アンケート登録のAPIも統合用に残している。
- `js/congestion.js`: `data.js` の混雑度計算を画面用に変換する。閾値・色の定義は `data.js` の `congestionLevels` のみ。
- `js/components/`: 共通ヘッダー、通知、人数調整UI。
- `js/pages/`: 画面別イベント処理。

Firebase権限が付与された後は、認証をFirebase Authentication、データ層をFirestoreに置き換える。現状は同期関数のため、Firebase化に伴い非同期処理・エラー処理・購読処理を調整する必要がある。参加人数の更新にはトランザクションまたは原子的更新を検討する。データモデルと権限ルールはチームで合意する。

**注意：仮認証・仮データは開発専用。クライアント内の権限チェックは本番のセキュリティ対策にならない。** 本番では認証済みユーザーのロールをサーバー側またはFirestore Security Rulesで検証し、スタッフは参加人数以外を変更できないようにする。ルームコード検証や管理者招待・初回パスワード設定・年度交代は本番認証として再実装する。初回設定はメール所有を検証する期限付き招待リンク等を使い、他者のパスワードを共有しない方式（本人再認証・権限のある管理者による削除）へ変更する。Firebaseへの接続自体は含まない。


## チーム共通 data.js への統合

元の `DEPARTMENTS_JSON`、`loadDepartmentsFromJson()`、`DEPARTMENTS` は保持した。学科ID・学科名・フロア・色・説明・講座情報・初期人数は共有されたファイルに合わせている。
各講座に編集・削除用の `id` を追加した。`current` / `max` / `staffCount` / `status` / `statusType` / `accentColor` / `lectures[].desc` の名前は変更していない。
旧 `seed.js` は削除した。旧保存キーのデータは引き継がず、共有データから開始する。

他メンバーのHTMLでも通常のscriptとして読み込める。既に読み込んでいる場合は追加不要（1ページ1回だけ）。

```html
<script src="data.js"></script>
<script src="participant.js"></script>
```

`DEPARTMENTS` は読み込み時に保存済みデータを反映する。`DEPARTMENTS_JSON` は初期値なので、現在値の取得には使用しない。

```js
const { departments } = CampusMock.readData();
// 例：参加者側でIT学科の人数を増やす（仮データ専用）
CampusMock.writeData(data => {
  const department = data.departments.find(d => d.id === "it");
  department.current += 1;
  return data;
});
// 保存後に status / statusType / statusColor も更新される。
// 同じページと別タブの変更を受け取り、必要な画面を再描画する。
const unsubscribe = CampusMock.subscribe(data => {
  console.log(data.departments);
});
```

`DEPARTMENTS` を直接編集する既存コードでは `CampusMock.saveDepartments()` で保存できるが、古いスナップショットで別タブの編集を上書きする可能性があるため、原則 `writeData()` を使う。LocalStorageの読み書きは同時更新に対して原子的ではない。

運営画面のデータ変更は `js/data/campus.js` 経由で行い、スタッフは `current` のみ変更可能。共通の低レベル保存API自体には認証を設けていないため、本番で使用しない。

チーム統合時は `data.js` と運営担当の4つのHTML、CSS/JSを取り込む。`index.html` と `map.html` は単体起動用なので、他メンバーのファイルを上書きしないこと。CSSのファイル名が重複する場合は運営用のスタイルを別名にするか、チーム内で統合する。


## 追加仕様（運営画面）

### 混雑度の共通判定

`CampusMock.getCongestion(current, max)` は `status`, `statusType`, `color`, `background`, `border`, `ratio`, `percentage` を返す。HTMLに閾値・色は置かない。`data.js` が保存済みデータの読み込み時にも再計算する。

| 混雑率 | status | statusType | color |
|---|---|---|---|
| 60%未満 | 空き | open | #047857 |
| 60%以上90%未満 | やや混雑 | crowded | #c2410c |
| 90%以上100%未満 | 混雑 | busy | #dc2626 |
| 100%以上 | 満員 | full | #a21caf |

他メンバーの既存 `crowded` はやや混雑の意味のまま。新しい `busy` への対応が必要。学科には `statusColor` も追加している。マップや参加者側で独自の判定・色指定をしている場合は共通JSを使用すること。

### ルームコード

管理者の「ルームコード」タブで現在のコードと配布URLを閲覧・コピーできる。生成するとランダムな8文字コードに切り替え、旧コードと旧スタッフセッションを無効化する。仮環境での共有は同じブラウザ・同じオリジンのみ。配布URLは現在のページのホストを使うのでlocalhostのURLは他端末では使えない。

### 管理者管理・初回設定

- 管理者管理タブでメールアドレスを登録する。重複不可（大文字小文字を区別しない）。
- 新規管理者は admin-login.html でメールを入力し、初回だけ8〜128文字のパスワードを2回入力して設定する。以降は通常ログイン。メール送信・所有確認は行わない仮実装。
- 設定済み管理者の削除は、指定通り削除対象自身のパスワードを照合する。自身の削除はログアウトし、最後の設定済み管理者は削除不可。新管理者が初回設定を終えてから旧管理者を削除する。
- 初回設定前の管理者は対象パスワードが存在しないので「招待を取り消す」として区別し、操作中の管理者のパスワードを確認する。
- 新規パスワードはWeb CryptoのPBKDF2でソルト付きハッシュ化して仮保存。初期のテスト用パスワードは公開の固定値。Live ServerはlocalhostまたはHTTPSで起動すること。
- 仮認証はブラウザから自由に改変できる。実際のメールアドレス・パスワードや個人情報を入れないこと。管理者機能・スタッフの無効化も本番セキュリティを保証しない。

運営担当の追加JS: `js/pages/admin-management.js`（ルームコードと管理者管理のUI）。
