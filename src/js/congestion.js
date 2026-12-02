// 画面用の変換。閾値と色の定義はルートの data.js に一元化。
export function getCongestion(current, max) {
  const info = globalThis.CampusMock.getCongestion(current, max);
  return { ...info, capacity: max, label: info.status };
}
