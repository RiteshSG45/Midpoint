import { Worker } from "node:worker_threads";
import { describe, expect, it } from "vitest";
import { cases, workerSource, starter } from "../src/lib/codeLab";

async function execute(
  code: string,
): Promise<{ actual?: unknown[]; error?: string }> {
  const worker = new Worker(
    `const {parentPort}=require('node:worker_threads');globalThis.self={postMessage:value=>parentPort.postMessage(value)};\n` +
      workerSource(code) +
      `\nparentPort.on('message',data=>self.onmessage({data}));`,
    { eval: true },
  );
  try {
    return await new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ error: "timeout" }), 1000);
      worker.once("message", (value) => {
        clearTimeout(timer);
        resolve(value);
      });
      worker.once("error", (err) => {
        clearTimeout(timer);
        resolve({ error: err.message });
      });
      worker.postMessage(cases.map(({ arr, target }) => ({ arr, target })));
    });
  } finally {
    await worker.terminate();
  }
}
describe("post-run code lab", () => {
  it("executes an implementation against the six official inputs", async () => {
    const result = await execute(
      `function binarySearch(a,t){let l=0,h=a.length-1;while(l<=h){const m=Math.floor((l+h)/2);if(a[m]===t)return m;if(a[m]<t)l=m+1;else h=m-1}return -1}`,
    );
    expect(result.actual).toEqual([5, 0, 6, -1, -1, 0]);
  });
  it("reports missing returns", async () =>
    expect((await execute(starter)).actual).toEqual(
      Array(6).fill("undefined"),
    ));
  it("keeps incorrect numeric outputs visible", async () =>
    expect((await execute("function binarySearch(){return 0}")).actual).toEqual(
      Array(6).fill(0),
    ));
  it("reports runtime errors", async () =>
    expect(
      (await execute("function binarySearch(){throw Error('Invalid bounds')}"))
        .error,
    ).toBe("Invalid bounds"));
  it("handles syntax errors", async () =>
    expect((await execute("function binarySearch(")).error).toBeTruthy());
  it("allows a stuck implementation to be terminated", async () =>
    expect(
      (await execute("function binarySearch(){while(true){}}")).error,
    ).toBe("timeout"));
});
