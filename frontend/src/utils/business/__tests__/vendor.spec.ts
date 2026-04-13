import { describe, expect, it } from "vitest";

import { buildVendorDeleteMessage, buildVendorSuccessMessage, validateVendorName } from "../vendor";

describe("vendor helpers", () => {
  it("rejects empty vendor names", () => {
    expect(validateVendorName("  ")).toBe("廠商名稱為必填");
  });

  it("builds create and update success messages", () => {
    expect(buildVendorSuccessMessage("create")).toBe("廠商建立成功");
    expect(buildVendorSuccessMessage("update")).toBe("廠商名稱已更新");
  });

  it("builds the delete message", () => {
    expect(buildVendorDeleteMessage(3)).toBe("已刪除 3 筆廠商");
  });
});
