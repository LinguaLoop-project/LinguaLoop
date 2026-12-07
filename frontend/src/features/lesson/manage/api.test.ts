import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, ERROR_KINDS, type RequestCase } from "@/test/mocks/axios";
import { lessonManageApi, toLessonApiError } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("lessonManageApi", () => {
  it.each<RequestCase>([
    ["detail", () => lessonManageApi.detail("admin", "L1"), { method: "get", url: "/admin/lessons/L1", timeout: 15_000 }],
    ["preview (cắt khoảng trắng)", () => lessonManageApi.preview(" https://youtu.be/x "), { method: "get", url: "/teacher/lessons/youtube/preview", params: { url: "https://youtu.be/x" } }],
    ["create (tiêu đề trống gửi null, chờ 3 phút)", () => lessonManageApi.create({ title: "  " } as never), { method: "post", url: "/teacher/lessons/youtube", body: { title: null }, timeout: 180_000 }],
    ["update", () => lessonManageApi.update("L1", { title: "t" } as never), { method: "put", url: "/teacher/lessons/L1", body: { title: "t" } }],
    ["updateSentences", () => lessonManageApi.updateSentences("L1", [], ["S1"], []), { method: "put", url: "/teacher/lessons/L1/sentences", body: { sentences: [], deletedIds: ["S1"], added: [] } }],
    ["suggest (chờ 3 phút)", () => lessonManageApi.suggest("L1", { kind: "level" } as never), { method: "post", url: "/teacher/lessons/L1/suggestions", body: { kind: "level" }, timeout: 180_000 }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each<RequestCase>([
    ["publish", () => lessonManageApi.publish("L1"), { method: "post", url: "/teacher/lessons/L1/publish" }],
    ["unpublish của giáo viên không gửi lý do", () => lessonManageApi.unpublish("teacher", "L1", "x"), { method: "post", url: "/teacher/lessons/L1/unpublish", body: null }],
    ["unpublish của quản trị viên gửi lý do", () => lessonManageApi.unpublish("admin", "L1", "x"), { method: "post", url: "/admin/lessons/L1/unpublish", body: { reason: "x" } }],
    ["remove", () => lessonManageApi.remove("L1"), { method: "delete", url: "/teacher/lessons/L1" }],
    ["restore đổi tên", () => lessonManageApi.restore("L1", " mới "), { method: "post", url: "/teacher/lessons/L1/restore", body: { title: "mới" } }],
    ["restore giữ tên", () => lessonManageApi.restore("L1", null), { method: "post", url: "/teacher/lessons/L1/restore", body: {} }],
  ])("%s gửi đúng yêu cầu", async (_name, run, expected) => {
    await run();
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("list gọi đường dẫn theo vai trò", async () => {
    const filter = { q: "", topicId: "", cefrLevel: "", pro: false, status: "all", ownerId: "" } as never;
    await lessonManageApi.list("teacher", filter, 0);
    expect(fakeApi.last()).toMatchObject({ method: "get", url: "/teacher/lessons", params: { page: 0 } });
  });

  it("topics chỉ giữ id và tên", async () => {
    fakeApi.reply([{ id: "T1", name: "Travel", lessonCount: 9 }]);
    await expect(lessonManageApi.topics()).resolves.toStrictEqual([{ id: "T1", name: "Travel" }]);
  });

  it("lỗi không phải của axios thì loại unknown (biên)", () => {
    expect(toLessonApiError(new Error("x"))).toMatchObject({ kind: "unknown", status: null });
  });

  it.each(ERROR_KINDS)("lỗi %i được đổi thành loại %s", async (status, kind) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(lessonManageApi.publish("L1")).rejects.toMatchObject({ kind, status, code: "SOME_CODE" });
  });

  it("mất mạng thì loại lỗi là network, không có mã trạng thái", async () => {
    fakeApi.offline();
    await expect(lessonManageApi.publish("L1")).rejects.toMatchObject({ kind: "network", status: null });
  });
});
