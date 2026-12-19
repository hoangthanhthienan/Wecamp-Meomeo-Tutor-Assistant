import { beforeEach, expect, it, vi } from "vitest";
import { fetchClasses } from "../src/services/class-service";
import { apiRequest } from "../src/services/api";

const auth = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock("../src/lib/supabase", () => ({ authClient: () => ({ auth }) }));
vi.mock("../src/services/api", () => ({ apiRequest: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  auth.getSession.mockResolvedValue({ data: { session: { access_token: "account-one" } } });
});

it("shares concurrent reads and fetches fresh data after completion", async () => {
  let finish!: (value: { items: [] }) => void;
  vi.mocked(apiRequest).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const first = fetchClasses();
  const second = fetchClasses();
  await vi.waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(1));
  finish({ items: [] });
  expect(await first).toEqual([]);
  expect(await second).toEqual([]);
  vi.mocked(apiRequest).mockResolvedValueOnce({ items: [] });
  await fetchClasses();
  expect(apiRequest).toHaveBeenCalledTimes(2);
});

it("keeps requests for different filters and sessions separate", async () => {
  const resolvers: Array<(value: { items: [] }) => void> = [];
  vi.mocked(apiRequest).mockImplementation(() => new Promise((resolve) => { resolvers.push(resolve); }));
  const first = fetchClasses();
  const filtered = fetchClasses("DRAFT");
  await vi.waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(2));
  auth.getSession.mockResolvedValue({ data: { session: { access_token: "account-two" } } });
  const otherAccount = fetchClasses();
  await vi.waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(3));
  resolvers.forEach((resolve) => resolve({ items: [] }));
  await Promise.all([first, filtered, otherAccount]);
});

it("discards failed requests so a retry can succeed", async () => {
  vi.mocked(apiRequest).mockRejectedValueOnce(new Error("Network unavailable"));
  await expect(Promise.all([fetchClasses(), fetchClasses()])).rejects.toThrow("Network unavailable");
  expect(apiRequest).toHaveBeenCalledTimes(1);
  vi.mocked(apiRequest).mockResolvedValueOnce({ items: [] });
  expect(await fetchClasses()).toEqual([]);
  expect(apiRequest).toHaveBeenCalledTimes(2);
});
