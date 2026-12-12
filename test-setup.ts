import { GlobalRegistrator } from "@happy-dom/global-registrator";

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

import "fake-indexeddb/auto";
import { afterEach } from "bun:test";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.location.hash = "";
});
