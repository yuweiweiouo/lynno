import { describe, expect, it } from "vitest";

import { resolveBuildOutDir, resolvePocketBaseBaseUrl } from "../runtime";

describe("runtime config", () => {
	it("uses pb_public as build outDir", () => {
		expect(resolveBuildOutDir()).toBe("../pb_public");
	});

	it("defaults PocketBase base url to root", () => {
		expect(resolvePocketBaseBaseUrl()).toBe("/");
	});
});
