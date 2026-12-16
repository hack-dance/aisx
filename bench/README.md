# Prompt renderer benchmark

Install in this directory with Bun 1.4.5. All inputs are synthetic. Run in production mode so the server renderers avoid development checks.

```sh
bun install --frozen-lockfile
NODE_ENV=production node --expose-gc run.ts
NODE_ENV=production bun run.ts
bun suite.ts && bun test ./build/
bunx tsc --noEmit --allowImportingTsExtensions --strict --skipLibCheck --target es2022 --module esnext --moduleResolution bundler *.ts
```

Append `--smoke` to either benchmark for a short check. Each line of stdout describes one engine, template and round. Compare the median and range across rounds. Latencies include UTF-8 encoding into a reusable buffer. The chat case resolves two promises inside the JSX tree for aisx and the spike. Synchronous server renderers receive the same data after resolution inside the timed task.

Heap figures are estimates in bytes per render. A separate batch keeps the outputs alive. `heapDelta` measures growth since a forced collection, `retained` measures growth after collecting again. GC and coarse counters can produce negative or zero samples. Bun also reports gross mimalloc traffic, which includes native allocations and misses allocations satisfied inside existing JS heap pages.

The spike is experimental. Matching the synthetic outputs and existing assertions does not establish compatibility for other inputs. Run `node --test edges.ts` and `SPIKE=1 node --test edges.ts` separately for intentionally failing probes of proposed semantics. These probes are outside the normal test suite.
