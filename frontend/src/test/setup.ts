import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

import { navigationState, routerMock } from "./navigation";

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => navigationState.pathname,
  useSearchParams: () => navigationState.searchParams,
  useParams: () => ({}),
}));

afterEach(() => {
  cleanup();
  Object.values(routerMock).forEach((fn) => fn.mockReset());
  navigationState.pathname = "/";
  navigationState.searchParams = new URLSearchParams();
  window.sessionStorage.clear();
});
