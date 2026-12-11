// The free tier allows a fixed number of embedding requests per minute for the
// whole project, so every request in this process goes through one queue with a
// gap between calls. A per-document gap would not be enough: two uploads at
// once would each keep to their own pace and together exceed the limit.
//
// Questions jump ahead of document chunks. Indexing a long document is hundreds
// of requests, and a person waiting on an answer should not sit behind them.

const MINIMUM_GAP_BETWEEN_REQUESTS_MS = 750;

type QueuedTask = {
  run: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
};

const questionTasks: QueuedTask[] = [];
const documentTasks: QueuedTask[] = [];

let isWorking = false;
let lastRequestFinishedAt = 0;

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function takeNextTask() {
  return questionTasks.shift() ?? documentTasks.shift();
}

async function work() {
  if (isWorking) return;
  isWorking = true;

  let task = takeNextTask();

  while (task) {
    const sinceLastRequest = Date.now() - lastRequestFinishedAt;
    if (sinceLastRequest < MINIMUM_GAP_BETWEEN_REQUESTS_MS) {
      await wait(MINIMUM_GAP_BETWEEN_REQUESTS_MS - sinceLastRequest);
    }

    try {
      task.resolve(await task.run());
    } catch (error) {
      task.reject(error);
    } finally {
      lastRequestFinishedAt = Date.now();
    }

    task = takeNextTask();
  }

  isWorking = false;
}

export function enqueueEmbedding<T>(priority: "question" | "document", run: () => Promise<T>) {
  return new Promise<T>((resolve, reject) => {
    const queue = priority === "question" ? questionTasks : documentTasks;
    queue.push({ run, resolve: resolve as (value: unknown) => void, reject });
    void work();
  });
}

export function queuedEmbeddingCount() {
  return questionTasks.length + documentTasks.length;
}
