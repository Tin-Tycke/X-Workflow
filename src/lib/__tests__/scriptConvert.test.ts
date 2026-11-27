import { describe, expect, it } from "vitest";
import {
  TARGET_AUDIENCES,
  convertToSimplified,
  convertToTraditional,
  getAudienceMeta,
} from "@/lib/scriptConvert";

describe("cross-region audience strategy and 简/繁 script converter", () => {
  it("maps Chinese-zone audiences to English sources and English-zone audience to Chinese sources", () => {
    expect(TARGET_AUDIENCES).toHaveLength(3);
    expect(getAudienceMeta("zh-CN").preferredSourceChannel).toBe("english");
    expect(getAudienceMeta("zh-TW").preferredSourceChannel).toBe("english");
    expect(getAudienceMeta("en").preferredSourceChannel).toBe("chinese");
  });

  it("converts between Simplified and Traditional Chinese accurately", () => {
    const simplified = "面向中文区用户的深度长文与软件测评";
    const traditional = convertToTraditional(simplified);
    expect(traditional).toBe("面向中文區用戶的深度長文與軟件測評");
    expect(convertToSimplified(traditional)).toBe(simplified);
  });
});
