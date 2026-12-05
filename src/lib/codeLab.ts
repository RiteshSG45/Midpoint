export const cases = [
  {
    name: "Practice array",
    arr: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    expected: 5,
  },
  {
    name: "First element",
    arr: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    expected: 0,
  },
  {
    name: "Last element",
    arr: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    expected: 6,
  },
  { name: "Absent target", arr: [1, 4, 7, 10, 13], target: 6, expected: -1 },
  { name: "Empty array", arr: [], target: 9, expected: -1 },
  { name: "Single element", arr: [8], target: 8, expected: 0 },
] as const;
export const starter =
  "function binarySearch(arr, target) {\n  // Return the target's index, or -1 if it is absent.\n  \n}";
// The worker receives only a function and the example inputs. No app state is sent.
export function workerSource(source: string) {
  return (
    `"use strict";\n` +
    source +
    `\n;self.onmessage = ({data}) => {
    try {
      const actual=data.map(({arr,target})=>{
        const result=binarySearch(arr,target);
        return Number.isSafeInteger(result)?result:typeof result==="undefined"?"undefined":"Expected an integer";
      });
      self.postMessage({actual});
    } catch(error){self.postMessage({error:String(error.message || error).slice(0,220)})}
  };`
  );
}
// This bridge runs in an iframe with an opaque origin. Its CSP is also
// inherited by the blob worker. The parent owns the watchdog independently.
export const runnerDocument = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><script>
addEventListener('message',function start(e){
 if(e.source!==parent || !e.ports[0])return;
 removeEventListener('message',start);
 const port=e.ports[0];let worker,url,timer;
 function finish(result){clearTimeout(timer);if(worker)worker.terminate();if(url)URL.revokeObjectURL(url);port.postMessage(result);port.close()}
 try{
  url=URL.createObjectURL(new Blob([e.data.script],{type:'text/javascript'}));
  worker=new Worker(url);
  worker.onmessage=e=>finish(e.data);
  worker.onerror=e=>{e.preventDefault();finish({error:e.message || 'JavaScript error'})};
  timer=setTimeout(()=>finish({error:"Stopped after 1,000 ms. Check that your search bounds change each iteration."}),1000);
  worker.postMessage(e.data.inputs);
 }catch(error){finish({error:String(error.message || error)})}
});
</script>`;
export type RunResult = { actual: (number | string)[] } | { error: string };
export function runCode(
  source: string,
  signal: AbortSignal,
): Promise<RunResult> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.hidden = true;
    frame.title = "Isolated JavaScript runner";
    frame.setAttribute("sandbox", "allow-scripts");
    const channel = new MessageChannel();
    let timer: ReturnType<typeof setTimeout>;
    let settled = false;
    function finish(value: RunResult) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      channel.port1.close();
      channel.port2.close();
      frame.remove();
      resolve(value);
    }
    const abort = () => finish({ error: "Run stopped." });
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    channel.port1.onmessage = ({ data }) => {
      if (typeof data?.error === "string") {
        finish({ error: data.error.slice(0, 220) });
        return;
      }
      if (
        !Array.isArray(data?.actual) ||
        data.actual.length !== cases.length ||
        !data.actual.every(
          (v: unknown) =>
            Number.isSafeInteger(v) ||
            (typeof v === "string" && v.length < 100),
        )
      ) {
        finish({ error: "Unexpected runner response." });
        return;
      }
      finish({ actual: data.actual });
    };
    frame.onload = () => {
      if (settled) return;
      clearTimeout(timer);
      timer = setTimeout(
        () =>
          finish({
            error:
              "Stopped after 1,000 ms. Check that your search bounds change each iteration.",
          }),
        1000,
      );
      try {
        frame.contentWindow!.postMessage(
          {
            script: workerSource(source),
            inputs: cases.map(({ arr, target }) => ({ arr, target })),
          },
          "*",
          [channel.port2],
        );
      } catch {
        finish({ error: "This browser could not start the code lab." });
      }
    };
    timer = setTimeout(
      () => finish({ error: "The code lab could not open. Try again." }),
      5000,
    );
    frame.srcdoc = runnerDocument;
    document.body.append(frame);
  });
}
