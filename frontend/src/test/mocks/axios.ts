import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

/**
 * Thay `@/api/axiosClient` trong test của các file API và service: một instance axios thật với adapter giả, nên đường dẫn,
 * tham số, thân yêu cầu và `AxiosError` giống khi chạy thật mà không cần mạng, store đăng nhập hay i18n.
 *
 *   vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());
 */
export interface SentRequest {
  client: "private" | "public";
  method: string;
  url: string;
  params: unknown;
  body: unknown;
  timeout: number;
}

type Reply =
  | { kind: "ok"; body: unknown; chunks?: string[] }
  | { kind: "http"; status: number; body: unknown }
  | { kind: "network" };

let reply: Reply = { kind: "ok", body: { data: null } };
const sent: SentRequest[] = [];

function parseBody(data: unknown): unknown {
  return typeof data === "string" ? JSON.parse(data) : data;
}

function adapter(client: SentRequest["client"]) {
  return async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    sent.push({
      client,
      method: config.method ?? "",
      url: config.url ?? "",
      params: config.params,
      body: parseBody(config.data),
      timeout: config.timeout ?? 0,
    });
    const response = (status: number, data: unknown): AxiosResponse => ({
      status,
      statusText: "",
      headers: {},
      config,
      data,
    });
    if (reply.kind === "network") throw new AxiosError("Network Error", "ERR_NETWORK", config);
    if (reply.kind === "http") {
      throw new AxiosError("fail", "ERR_BAD_RESPONSE", config, undefined, response(reply.status, reply.body));
    }
    let received = "";
    for (const chunk of reply.chunks ?? []) {
      received += chunk;
      config.onDownloadProgress?.({ event: { target: { responseText: received } } } as never);
    }
    return response(200, reply.body);
  };
}

export function fakeAxiosModule() {
  return {
    axiosClient: axios.create({ adapter: adapter("private") }),
    publicAxios: axios.create({ adapter: adapter("public") }),
  };
}

export const fakeApi = {
  reset() {
    reply = { kind: "ok", body: { data: null } };
    sent.length = 0;
  },
  /** Phản hồi thành công theo khuôn `ApiResponse`: `{ data: payload }`. */
  reply(payload: unknown) {
    reply = { kind: "ok", body: { data: payload } };
  },
  /** Phản hồi dạng luồng: gọi `onDownloadProgress` theo từng đoạn rồi trả cả chuỗi. */
  replyStream(chunks: string[]) {
    reply = { kind: "ok", body: chunks.join(""), chunks };
  },
  fail(status: number, body: unknown = {}) {
    reply = { kind: "http", status, body };
  },
  offline() {
    reply = { kind: "network" };
  },
  last(): SentRequest {
    const request = sent[sent.length - 1];
    if (!request) throw new Error("Chưa có yêu cầu nào được gửi");
    return request;
  },
};

/** Một dòng trong bảng kiểm tra yêu cầu: tên hàm, cách gọi, phần yêu cầu mong đợi. */
export type RequestCase = [name: string, run: () => Promise<unknown>, expected: Partial<SentRequest>];

/** Mã trạng thái và loại lỗi mà `toAdminApiError`, `toLessonApiError`, `toReportApiError` trả về. */
export const ERROR_KINDS: [status: number, kind: string][] = [
  [400, "validation"],
  [401, "unauthorized"],
  [403, "forbidden"],
  [404, "notFound"],
  [409, "conflict"],
  [500, "server"],
  [503, "server"],
  [418, "unknown"],
];

/** Mã trạng thái cho các API không đổi lỗi: lỗi phải tới được nơi gọi nguyên vẹn. */
export const PASSED_STATUSES = [401, 403, 409, 500];
