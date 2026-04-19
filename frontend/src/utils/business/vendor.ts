export function validateVendorName(name: string) {
  return name.trim() ? "" : "廠商名稱為必填";
}

export function buildVendorSuccessMessage(mode: "create" | "update") {
  return mode === "create" ? "廠商建立成功" : "廠商資料已更新";
}

export function buildVendorDeleteMessage(count: number) {
  return `已刪除 ${count} 筆廠商`;
}
