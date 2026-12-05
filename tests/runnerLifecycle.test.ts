import { afterEach, expect, it, vi } from "vitest";
import { runCode } from "../src/lib/codeLab";
function mount() {
  vi.useFakeTimers();
  const frame = {
    setAttribute: vi.fn(),
    remove: vi.fn(),
    onload: () => {},
    contentWindow: { postMessage: vi.fn() },
  };
  vi.stubGlobal("document", {
    createElement: () => frame,
    body: { append: vi.fn() },
  });
  return frame;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("closes the isolated frame after its execution budget", async () => {
  const frame = mount();
  const result = runCode(
    "function binarySearch(){}",
    new AbortController().signal,
  );
  frame.onload();
  expect(frame.setAttribute).toHaveBeenCalledWith("sandbox", "allow-scripts");
  vi.advanceTimersByTime(1000);
  expect(await result).toMatchObject({
    error: expect.stringContaining("1,000 ms"),
  });
  expect(frame.remove).toHaveBeenCalledOnce();
});
it("cancels cleanly when the learner starts another run", async () => {
  const frame = mount();
  const controller = new AbortController();
  const result = runCode("", controller.signal);
  controller.abort();
  frame.onload();
  expect(await result).toEqual({ error: "Run stopped." });
  expect(frame.contentWindow.postMessage).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
it("recovers when the frame never loads", async () => {
  mount();
  const result = runCode("", new AbortController().signal);
  vi.advanceTimersByTime(5000);
  expect(await result).toMatchObject({
    error: expect.stringContaining("could not open"),
  });
});
