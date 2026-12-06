import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DeckApiError, DeckCard } from "./deckManageTypes";

const content = vi.hoisted(() => ({ addGroup: vi.fn(), deleteGroup: vi.fn() }));
const decks = vi.hoisted(() => ({ create: vi.fn(), remove: vi.fn(), addFromDictionary: vi.fn() }));
vi.mock("./deckContentApi", () => ({ deckContentApi: content }));
vi.mock("./myDecksApi", () => ({ myDecksApi: decks }));

import {
  NEW_OPTION,
  QuickAddError,
  loadLastChoice,
  pickDeckId,
  pickGroupId,
  quickAddFailure,
  runQuickAdd,
  saveLastChoice,
} from "./quickAdd";

const apiError = (over: Partial<DeckApiError>): DeckApiError =>
  ({ kind: "unknown", status: null, message: null, fieldErrors: [], code: null, details: {}, ...over }) as DeckApiError;
const card = { id: "c1", word: "invoice" } as DeckCard;

beforeEach(() => {
  vi.clearAllMocks();
  decks.remove.mockResolvedValue(undefined);
  content.deleteGroup.mockResolvedValue(undefined);
});

describe("pickDeckId and pickGroupId (UC-HT-10, Q2)", () => {
  it("ưu tiên bộ thẻ dùng gần nhất, rồi bộ thẻ đầu tiên, rồi bộ thẻ mới", () => {
    const list = [{ id: "a" }, { id: "b" }];
    expect(pickDeckId(list, "b")).toBe("b");
    expect(pickDeckId(list, "gone")).toBe("a");
    expect(pickDeckId([], "b")).toBe(NEW_OPTION);
  });

  it("ưu tiên nhóm dùng gần nhất, rồi nhóm cuối của bộ thẻ, rồi nhóm mới", () => {
    const list = [{ id: "g1" }, { id: "g2" }];
    expect(pickGroupId(list, "g1")).toBe("g1");
    expect(pickGroupId(list, "gone")).toBe("g2");
    expect(pickGroupId([], null)).toBe(NEW_OPTION);
  });
});

describe("last choice storage", () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("nhớ lựa chọn riêng cho từng học viên", () => {
    saveLastChoice("u1", { deckId: "d", groupId: "g" });
    expect(loadLastChoice("u1")).toEqual({ deckId: "d", groupId: "g" });
    expect(loadLastChoice("u2")).toBeNull();
    expect(loadLastChoice(undefined)).toBeNull();
  });

  it("bỏ qua dữ liệu hỏng", () => {
    store.set("ll.quickAdd.u1", "{oops");
    expect(loadLastChoice("u1")).toBeNull();
    store.set("ll.quickAdd.u1", JSON.stringify({ deckId: 3 }));
    expect(loadLastChoice("u1")).toBeNull();
  });
});

describe("runQuickAdd (BR-HT-28)", () => {
  it("thêm thẳng vào bộ thẻ và nhóm đã có", async () => {
    decks.addFromDictionary.mockResolvedValue(card);
    const result = await runQuickAdd({ headword: "invoice", meaningNo: 1, deck: { id: "d" }, group: { id: "g" } });
    expect(result).toEqual({ deckId: "d", groupId: "g", card });
    expect(decks.addFromDictionary).toHaveBeenCalledWith("d", "g", { headword: "invoice", meaningNo: 1, sentenceId: undefined });
    expect(decks.create).not.toHaveBeenCalled();
    expect(content.addGroup).not.toHaveBeenCalled();
  });

  it("khi bộ thẻ và nhóm là mới thì tạo chúng trước và truyền kèm câu của bài học", async () => {
    decks.create.mockResolvedValue({ id: "nd" });
    content.addGroup.mockResolvedValue({ id: "ng" });
    decks.addFromDictionary.mockResolvedValue(card);
    const result = await runQuickAdd({
      headword: "invoice",
      meaningNo: 2,
      sentenceId: "s1",
      deck: { newName: "Công sở" },
      group: { newName: "Từ mới" },
    });
    expect(result.deckId).toBe("nd");
    expect(result.groupId).toBe("ng");
    expect(decks.create).toHaveBeenCalledWith("Công sở");
    expect(content.addGroup).toHaveBeenCalledWith("nd", "Từ mới", "learner");
    expect(decks.addFromDictionary).toHaveBeenCalledWith("nd", "ng", { headword: "invoice", meaningNo: 2, sentenceId: "s1" });
  });

  it("xóa nhóm vừa tạo khi từ đã có trong bộ thẻ", async () => {
    content.addGroup.mockResolvedValue({ id: "ng" });
    decks.addFromDictionary.mockRejectedValue(apiError({ kind: "conflict", code: "VOCAB_CARD_WORD_TAKEN" }));
    await expect(
      runQuickAdd({ headword: "invoice", meaningNo: 1, deck: { id: "d" }, group: { newName: "Từ mới" } }),
    ).rejects.toBeInstanceOf(QuickAddError);
    expect(content.deleteGroup).toHaveBeenCalledWith("d", "ng", "learner");
    expect(decks.remove).not.toHaveBeenCalled();
  });

  it("xóa bộ thẻ vừa tạo khi thêm thẻ thất bại", async () => {
    decks.create.mockResolvedValue({ id: "nd" });
    content.addGroup.mockResolvedValue({ id: "ng" });
    decks.addFromDictionary.mockRejectedValue(apiError({ kind: "notFound", code: "VOCAB_MEANING_NOT_FOUND" }));
    await expect(
      runQuickAdd({ headword: "invoice", meaningNo: 1, deck: { newName: "Công sở" }, group: { newName: "Từ mới" } }),
    ).rejects.toBeInstanceOf(QuickAddError);
    expect(decks.remove).toHaveBeenCalledWith("nd");
  });

  it("giữ nguyên nhóm đã có khi thêm thất bại và báo bước bị lỗi", async () => {
    decks.addFromDictionary.mockRejectedValue(apiError({ kind: "network" }));
    const error = await runQuickAdd({ headword: "x", meaningNo: 1, deck: { id: "d" }, group: { id: "g" } }).catch((e) => e);
    expect(error).toBeInstanceOf(QuickAddError);
    expect((error as QuickAddError).stage).toBe("card");
    expect(content.deleteGroup).not.toHaveBeenCalled();
    expect(decks.remove).not.toHaveBeenCalled();
  });

  it("dừng ở bước tạo bộ thẻ khi tên bộ thẻ đã bị dùng", async () => {
    decks.create.mockRejectedValue(apiError({ kind: "conflict" }));
    const error = await runQuickAdd({ headword: "x", meaningNo: 1, deck: { newName: "A" }, group: { newName: "B" } }).catch((e) => e);
    expect((error as QuickAddError).stage).toBe("deck");
    expect(content.addGroup).not.toHaveBeenCalled();
  });
});

describe("quickAddFailure (AC-HT-73, AC-HT-74)", () => {
  const at = (stage: "deck" | "group" | "card", error: DeckApiError) => quickAddFailure(new QuickAddError(stage, error));

  it("nêu tên nhóm đã chứa từ đó", () => {
    const error = apiError({ kind: "conflict", code: "VOCAB_CARD_WORD_TAKEN", details: { groupName: "Văn phòng" } });
    expect(at("card", error)).toEqual({ kind: "taken", groupName: "Văn phòng" });
  });

  it("ánh xạ thiếu nghĩa, bài học bị cấm và bộ thẻ không tồn tại", () => {
    expect(at("card", apiError({ kind: "notFound", code: "VOCAB_MEANING_NOT_FOUND" }))).toEqual({ kind: "meaningGone" });
    expect(at("card", apiError({ kind: "forbidden" }))).toEqual({ kind: "forbidden" });
    expect(at("card", apiError({ kind: "notFound", code: "VOCAB_DECK_NOT_FOUND" }))).toEqual({ kind: "gone" });
  });

  it("đưa lỗi tên bộ thẻ và tên nhóm vào đúng trường của từng loại", () => {
    expect(at("deck", apiError({ kind: "conflict" }))).toEqual({ kind: "deckName", error: "Duplicate" });
    expect(at("group", apiError({ kind: "conflict", code: "VOCAB_GROUP_NAME_TAKEN" }))).toEqual({ kind: "groupName", error: "Duplicate" });
    expect(at("group", apiError({ kind: "validation", fieldErrors: [{ field: "name", code: "Size" }] }))).toEqual({
      kind: "groupName",
      error: "Size",
    });
  });

  it("yêu cầu thử lại khi lỗi mạng hoặc lỗi không xác định", () => {
    expect(at("card", apiError({ kind: "network" }))).toEqual({ kind: "retry" });
    expect(quickAddFailure(new Error("boom"))).toEqual({ kind: "retry" });
  });
});
