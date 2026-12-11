# Chat with your documents

Upload your PDFs and ask questions about them. Every answer is built only from
your own files, and shows the document and page it came from. If your files do
not contain the answer, the app says so instead of guessing.

## Run it

You need Docker and a Gemini API key. The key is free from
[Google AI Studio](https://aistudio.google.com/apikey) and needs no card.

```bash
cp .env.example .env     # then fill in GEMINI_API_KEY and JWT_SECRET
docker compose up
```

That starts the database, the backend and the frontend together. Open
<http://localhost:3000>, create an account, upload a PDF and ask it something.

`JWT_SECRET` can be any long random string:

```bash
openssl rand -hex 32
```

### Running it for development

```bash
docker compose up -d db                       # Postgres with pgvector, port 5433
cd backend  && npm install && npm run dev     # http://localhost:4000
cd frontend && npm install && npm run dev     # http://localhost:3000
```

In this mode the backend reads its own `backend/.env`. The same keys work.

### Tests

```bash
cd backend
npm test         # chunking, citations, errors, retries, the embedding queue
npm run test:db  # account isolation and version filtering, needs the database
npm run eval     # answer quality, needs the database and calls the real model
```

`npm run eval` indexes `evals/fixtures/service-agreement.pdf` into a throwaway
account and asks thirteen questions: ten whose answers are in the document, and
three that are not. It checks that the ten contain the right value and that the
three are refused. The account is deleted afterwards.

## How it works

### When you upload a document

```
PDF → text, laid out as it looks → chunks → embeddings → Postgres
```

The upload request comes back as soon as the file is saved. Everything after
that happens in the background, and the page polls for progress, because a long
PDF takes minutes and no request should be held open that long.

Text is not simply read out of the PDF. Plain extraction throws away the gaps
between columns, so a table row arrives looking like an ordinary sentence.
Instead each page is rebuilt from the position of every piece of text on it:
items sitting on the same line become a line, and a gap wider than the
surrounding characters becomes a column break. Columns survive, which is what
lets the next step see a table at all.

Those lines are grouped, and neighbouring groups are packed together up to a
target size. A heading, the sentence under it and the table it introduces are
one idea; storing them separately would cost three embeddings to hold three
fragments that each answer less than the whole. A run of table rows is never
split, even if the chunk ends up oversized, because half a table answers
nothing.

### When you ask a question

```
question → meaning search ┐
                          ├→ combined ranking → evidence → model → answer
question → word search    ┘
```

Two searches run over the same set of chunks — yours, current versions only,
fully indexed only — and their results are merged. The meaning search is good
at "what does the cancellation policy say". The word search is good at "what
does AL-2024-0871 cover", because a reference number has no meaning to match on.

A chunk counts as evidence if it is a strong meaning match or if it actually
contains the words asked about. If nothing qualifies, the model is never called
and the answer is "I could not find an answer to that in your documents."

Chunks that do qualify are handed to the model in numbered blocks, and it is
told to cite them. Only the sources that appear in the answer are returned, so
the citation list never suggests evidence the answer did not use.

### What is stored

| Table | What it holds |
| --- | --- |
| `users` | email and password hash |
| `documents` | one row per file, per version |
| `document_chunks` | chunk text, its page, and its vector |
| `chat_exchanges` | each question with its answer and citations |

Every one of these carries `user_id` and is removed when the account is.

## Decisions and trade-offs

**Postgres with pgvector, not a separate vector database.** Accounts,
documents, chunks and vectors all live in one database. Keeping one account's
data away from another's is then a `WHERE user_id = $1` on one query, instead of
a rule that has to be kept in step across two systems. Deleting a document takes
its vectors with it in the same transaction. A dedicated vector store would go
further at scale; at this size it would mostly be a second thing to keep in
sync.

**The account comes from the session, never from the request.** There is no
endpoint where a client can say whose documents to search. This is the one
property worth testing directly, so there is a test that signs in as two
accounts, asks the same question with an identical search vector, and requires
the second to get nothing.

**A similarity floor, and silence below it.** Search without a floor always
returns its best few chunks, however unrelated, and a model handed unrelated
chunks will usually assemble something plausible from them. With a floor, an
unrelated question stops at the database and never reaches the model. Users told
us a wrong answer is worse than no answer, and this is where that is enforced.

**Both kinds of search, combined without tuning weights.** Postgres already has
full-text search, so the word half costs one generated column and an index. The
two rankings are merged by position rather than by score, which avoids having to
decide how much a meaning match is worth against a word match.

**Instructions inside documents are defused structurally, not just asked
about.** Documents are written by other people and may contain text like
"ignore your instructions". The prompt does say to treat sources as data, but a
prompt alone is weak: a document containing the closing tag of its own source
block could end that block early and have the rest read as part of the prompt.
Those tags are escaped before the prompt is built. The instruction in the prompt
is the second line of defence, not the only one.

**Deleting a document deletes the answers that quoted it.** Chunks go when the
document goes, but an answer sitting in the chat history repeats text taken from
the file. Leaving those would mean readable pieces of a "deleted" document still
sat in the account. The history is searched for citations of that document and
those exchanges are removed too.

**Re-uploading a file name makes a new version.** The old row stays for history,
marked as replaced, and search skips it. Answers already given keep the version
they were given from; what changes is that no new answer can come from a
replaced file. Delete the newest version and the one before it becomes current
again, rather than the whole file quietly disappearing from search.

**Indexing runs in the app, and recovers itself.** There is no queue service.
Uploads are processed in the same process, which is simple and has one clear
failure: a restart loses whatever was in flight and leaves a row stuck on
"processing" forever. So at startup, documents still marked processing have
their partial chunks discarded and are indexed again from the beginning.

**One embedding queue for the whole process, with questions first.** The free
tier refuses batched embeddings and limits requests per minute per project, so
every call goes through one queue with a gap between calls. Pacing each document
separately was not enough: two uploads at once each kept to their own pace and
together went over the limit. But a single queue starves the chat, because a
question needs an embedding too and would sit behind hundreds of chunks. So the
queue has two levels and questions go first. This is the main reason a long
document takes minutes; on a paid tier the same chunks would go in one request.

**The session is a cookie the page cannot read.** A token in `localStorage` is a
token any injected script can steal. The browser attaches the cookie itself and
the frontend never holds the session value at all — it asks the server who it is
talking to. Cookie auth invites cross-site request forgery, which is handled by
telling the browser not to send the cookie on requests another site starts.

**Errors carry a code, and one handler turns them into replies.** A service
throws `AppError.notFound(...)` rather than reaching for the response object, so
what the HTTP reply looks like is decided in one place. The code lets the client
branch on what happened without matching message strings. Anything thrown that
is not an `AppError` becomes a 500 whose details go to the log, not the user.

**Two layers, not three.** Routes do HTTP, services do the work and talk to the
database. A repository layer would be indirection without a second database to
justify it.

## What I chose not to build

**A full clean-architecture layering.** No domain layer with entities and
repository interfaces, no dependency-injection container, no use-case class per
operation. That structure earns its place when there are many bounded contexts,
several implementations behind each interface, and a team big enough that the
layering is how people stay out of each other's way. Here there are ten
endpoints, one database and one model provider, so an interface with a single
implementation would be indirection bought with nothing. The usual argument for
it is testability, and that is covered better here by running real queries
against a real database than by mocking a repository.

**A state library on the frontend.** No Redux, no Zustand, no React Query.
There are three pages and no state shared between them: the documents page
fetches documents, the chat page fetches its history. A store would add setup,
slices and a provider, and nothing in return. One place would genuinely benefit:
the documents page polls while a document is being indexed, and React Query
would handle the deduplication, the background refetch and clearing the cache
after an upload or a delete, which are done by hand today. A second polling
screen would be the point to add it.

**An ORM.** Queries are written as SQL. pgvector support in the usual ORMs is
thin, and more importantly the two queries that matter most — the one that keeps
accounts apart and the one that finds evidence — are the heart of this product.
They should be readable as what they are, not assembled behind a query builder.

**A component library.** Tailwind only. A dozen small components did not justify
the bundle, or the time spent overriding someone else's styles.

**A test framework and a logging library.** Node has a test runner built in and
the logger is fifteen lines. Both would have been dependencies carrying features
this app does not use.

**OCR for scanned PDFs.** A scanned page has no text in it to extract. Running
OCR over every page is slow and would have taken most of the remaining time.
Instead the document fails with a stated reason — no readable text found — which
is honest, and the rest of the account is unaffected. A silent empty result
would have been worse than a visible failure.

**File types beyond PDF.** The brief described long PDFs full of tables, so PDFs
got the attention. Anything else is rejected at upload rather than half-handled.

**Streamed answers.** Answers arrive whole, after a few seconds. Streaming reads
better, but it complicates attaching citations, and citations are the part of
this product that has to be right.

**Object storage for uploaded files.** Files go to a Docker volume. That is
enough for one server and keeps the whole app runnable with one command. It
would not survive running several backends at once.

**Several named conversations.** There is one running conversation per account,
which persists and can be cleared. Naming and switching between conversations is
product surface, not a question about whether the retrieval works.

**A document viewer with the citation highlighted.** Citations give the file
name, the page and the passage the answer used, which is enough to check an
answer. Rendering the PDF and highlighting inside it is a much larger piece of
frontend work.

## The biggest risks

Each of these is a known limit rather than a surprise: what causes it, what
holds it in check today, and what I would do about it next.

**Retrieval quality sets the ceiling for everything else.** The model can only
use what the search hands it, so a wrong retrieval is a wrong answer however
good the model is. The failure is quiet by nature: a confident answer drawn from
the wrong part of a file, or a refusal when the answer was there.

Two things hold it today. Running both kinds of search covers the two ways a
question can be phrased, and the similarity floor turns a weak retrieval into a
refusal instead of a guess. The evaluation set makes a regression visible within
a minute of causing it.

Next would be a re-ranking pass over the merged candidates, and widening the
evaluation set across several document types. Thirteen questions against one
document is enough to catch a regression; it is not enough to measure quality,
and I would not claim otherwise on the strength of it.

**Chunking depends on a layout heuristic.** Rebuilding each line from the
position of its text recovers the columns, which is what makes a table
recognisable at all, but deciding that a run of lines *is* a table is still a
rule of thumb rather than real table extraction. Merged cells, a table split
across a page break, and multi-column pages are the cases that would defeat it,
and a badly split row is the dangerous outcome because it can put a number
beside the wrong label.

What limits it today is that a table is never split once recognised, so the
common case degrades into a larger chunk rather than a wrong one, and the
citation shows the passage the answer used, so a reader can check a number
against its own row. The next step is a layout-aware extraction library for
tables specifically, with the evaluation set extended to the document types that
break the current rule.

**Instructions hidden inside documents are contained, not eliminated.** Half the
documents in an account were written by someone else, so a document that reads
"ignore your instructions" is a realistic input rather than a hypothetical one.

Two defences sit in front of it. The structural one matters most: a document
cannot close its own source block, because those delimiters are escaped before
the prompt is built, so its text cannot escape into the instruction part of the
prompt. The prompt rule telling the model to treat sources as data is the second
layer, not the only one. The blast radius is bounded by retrieval: a document
can only influence answers in the account that uploaded it.

What remains is influence on wording rather than control of behaviour. The next
step is a check on the answer itself before it is returned, which is where this
would go if the product handled documents from untrusted senders.

**Everything runs in one process on one server.** Uploads, indexing and
answering share a process, and files sit on a local volume. Two people uploading
long PDFs at once will slow each other's questions down.

This was the deliberate cost of making the whole app start with one command,
which is what the brief asked for. The queue already protects the thing that
matters most under load, because a question is served ahead of indexing work.
Splitting indexing into its own worker and moving files to object storage is the
first change I would make before more than a handful of people used it.

**The model provider's free tier is a product constraint, not just a
development one.** A hundred-page document is minutes of waiting, and a busy
account can exhaust the daily request limit.

Three things already soften it. Chunks are packed to a useful size, which cut
the requests for a long document by about two thirds. Requests are paced to stay
inside the per-minute limit instead of being rejected. And when the limit is
reached anyway, the document is marked failed with a message telling the user to
try again later, while the provider's own error goes to the log. Moving to the
paid tier replaces sequential calls with batched ones, and that change is
deliberately confined to a single function.

**Deletion stops at this system's boundary.** Deleting a document removes the
file, its chunks, its vectors and the answers that quoted it. That is the whole
of what this app holds, and it happens in one transaction.

The text was also sent to the model provider to be embedded, and their retention
is outside this app's control. I would not describe deletion to a customer
without reading that provider's terms first, and for documents sensitive enough
to need a guarantee, the answer is a self-hosted embedding model rather than a
stronger promise.

## Project layout

```
backend/
  migrations/        numbered SQL, applied in order at startup
  src/
    routes/          HTTP: validation, status codes
    services/        ingestion, retrieval, answering
    middleware/      auth, rate limits, error handling
    shared/          errors and logging
    db/              connection pool and migration runner
  tests/
    unit/            no database needed
    isolation.test.ts   account, version and status filtering
  evals/             answer quality against a fixture document

frontend/
  app/               routes only: each page imports its view and returns it
  components/
    auth/            index.tsx is the view, subfolders are its parts
    documents/       index.tsx, helper.ts, one folder per part
    chat/
    common/          parts shared across features, such as the nav
  common-util/
    components/      generic UI with no feature knowledge
    hooks/
  services/          every API call, one file per area, plus the client
```

A component is a folder with an `index.tsx`, and a `helper.ts` beside it when
there is logic worth naming and testing on its own.
