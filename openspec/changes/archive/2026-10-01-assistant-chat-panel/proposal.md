# Proposal — assistant-chat-panel

## Why

Ray's direction of 28 September 2026: the platform gets an AI assistant that presenters and
reviewers can ask what is going on — why an alarm fired, why a job is late, why a caretaker
cannot take a job on a given day. The agent itself is being configured on a separate agent
platform (instructions, a read-only connector to the `szs` ClickHouse database); this change
builds the place in the product where it is asked, so the endpoint can be wired in when its
details arrive.

`brief.md Part 01 — 1 · A caretaker gets a work order, not a data dump` is the standard the
answers are held to: a question about the screen gets the reason, not a table of numbers.

## What Changes

- **An Ask control in the band**, beside the session menu, on every tab. It opens a chat panel
  docked over the right of the view; the view underneath keeps working.
- **The panel sends what the reader is looking at with the question**: the tab, and the
  school, block, room or device when one is open, plus the data-source word from the clock
  line. The panel shows that context as "Asking about …" and it can be switched off.
- **Suggested questions** when the conversation is empty, chosen from what is open — a room, a
  school, the Operations tab — so a first-time reader has somewhere to start.
- **Conversation**: the reader's messages and the assistant's answers, with a pending state
  that can be stopped, a failure state that says why and offers to try again, a copy control
  on each answer, and a *New conversation* control. Answers are rendered from a safe subset of
  Markdown (paragraphs, lists, emphasis, code, tables) built as DOM, never as HTML.
- **Honest connection state.** The panel states whether the assistant is connected. Until the
  endpoint is wired it says *Not connected*, and a question sent anyway is marked as not sent
  rather than answered.
- **One client, one contract.** `src/app/assistant/client.js` asks the platform's own API at
  `/api/assistant/status` and `/api/assistant/ask`. The agent platform's address and key will
  live in the API's environment, never in the browser bundle.

## Out of scope

- **Wiring the agent.** The API routes, the agent platform's address, its key and the request
  format it expects are not built here; they are blocked on details Ray will supply.
- No stored history: a conversation lives in the tab until it is closed or reset.
- No voice, attachments, or streaming tokens.
- No change to any view, the store, the seam or the rule engine.

## Simulated and real

Nothing is simulated. No answer is generated in the browser, no canned reply stands in for the
agent, and until the endpoint exists the panel says it is not connected. The context it sends
is the reader's own selection.

## What the buyer concludes

The platform can be asked about itself in plain language, from wherever the reader is standing
in it, and it is honest about when that help is not available.
