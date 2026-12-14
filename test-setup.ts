import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterEach } from "bun:test";

const nativeWebApis = {
  Response: globalThis.Response,
  Request: globalThis.Request,
  Headers: globalThis.Headers,
  Blob: globalThis.Blob,
  File: globalThis.File,
  FormData: globalThis.FormData,
  fetch: globalThis.fetch,
  URL: globalThis.URL,
  URLSearchParams: globalThis.URLSearchParams,
};

GlobalRegistrator.register();
Object.assign(globalThis, nativeWebApis);

await import("fake-indexeddb/auto");
const { cleanup } = await import("@testing-library/react");

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.location.hash = "";
});
