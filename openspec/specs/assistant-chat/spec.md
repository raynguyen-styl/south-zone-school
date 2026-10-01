# assistant-chat Specification

## Purpose
A reader on any tab can ask the SAM agent about what is on screen — why an alarm fired, why a
job is late or unassigned, what a sensor has read — and the panel carries their context with the
question, shows only the agent's own answer to it, and says in words when the agent cannot be
asked. The page asks over the event mesh itself, as `changi-terminal-demo` does
(`assistant-direct-to-mesh`); the panel never answers in the agent's place.

## Requirements

### Requirement: An assistant can be asked from every tab

The band SHALL carry an Ask control on every tab that opens and closes a chat panel docked over
the right of the view. The view SHALL remain usable while the panel is open, and the
conversation SHALL survive changing tab. Escape SHALL close the panel and return focus to the
Ask control.

#### Scenario: The panel opens from any tab

- **WHEN** the Ask control is activated on any of the four tabs
- **THEN** the chat panel opens and focus moves to its question field

#### Scenario: The conversation survives a tab change

- **WHEN** a question has been asked and the reader changes tab
- **THEN** the panel still holds the conversation

#### Scenario: Escape closes the panel

- **WHEN** focus is in the panel and Escape is pressed
- **THEN** the panel closes and focus is on the Ask control

### Requirement: A question carries what the reader is looking at, and says so

Each question SHALL be sent with the reader's context — the tab, the school, block, room or
device open, the Operations panel, the place as a readable path, and the data-source word —
unless the reader has switched context off. The panel SHALL show the context it will send.

#### Scenario: The context is shown before it is sent

- **WHEN** a room is open on the dashboard and the panel is open
- **THEN** the panel states that it is asking about that room's path

#### Scenario: Context can be withheld

- **WHEN** the reader switches context off and asks a question
- **THEN** the question is sent with no selection in it

### Requirement: An answer is rendered safely, and each state of a question is visible

Answers SHALL be rendered from a Markdown subset — paragraphs, headings, lists, emphasis, code
and tables — built as elements with text content, never as HTML. A question waiting for its
answer SHALL show that it is waiting and offer to stop; a failed question SHALL say why and
offer to try again; each answer SHALL offer to copy it. The empty conversation SHALL offer
suggested questions chosen from what is open.

#### Scenario: Markup in an answer is shown as text

- **WHEN** an answer contains `<img src=x onerror=alert(1)>`
- **THEN** the text is shown and no element is created from it

#### Scenario: A table in an answer is a table

- **WHEN** an answer contains a Markdown pipe table
- **THEN** it is rendered as a table with a header row

#### Scenario: Suggestions follow the selection

- **WHEN** the conversation is empty and a room is open
- **THEN** at least one suggested question is about that room

### Requirement: The page asks the agent over the event mesh itself

The assistant panel SHALL publish each question on
`STYL/iot/south-zone-school/system/shared/v1/sam/chat/request` from the page's own Solace session,
and SHALL take its answer from the matching `response` topic or its failure from the matching
`error` topic. The request SHALL be `{ correlationId, text, context, ts, source }` with a fresh
`correlationId` per question, `source` of `south-zone-schools`, and the conversation's earlier
turns in `context.history`. No API route SHALL stand between the page and the agent. The topic
domain SHALL NOT be configurable, so a sibling demonstration's settings cannot send this estate's
questions to another agent.

This is the wiring `changi-terminal-demo` and `farm-monitoring` use, by Ray's direction of
30 September 2026.

#### Scenario: A question is published with its id

- **WHEN** a reader asks a question with the session connected
- **THEN** one message is published on the request topic carrying a new `correlationId`, the
  question as `text`, the reader's context with its history, and `source`

#### Scenario: The answer with the question's id is shown

- **WHEN** a frame on the response topic carries that `correlationId` and answer text
- **THEN** the panel shows the text as the answer

#### Scenario: A frame on the error topic is a failure with its reason

- **WHEN** a frame on the error topic carries that `correlationId`
- **THEN** the question fails and the panel shows the frame's text as the reason, with a way to
  try again

#### Scenario: The broker client is loaded only when the panel asks

- **WHEN** the page is used without opening the assistant panel
- **THEN** the broker client library is not downloaded and no broker session is opened

### Requirement: Only a question's own answer is delivered to it

A frame naming another question's `correlationId` SHALL never be delivered. A frame naming no id
SHALL be delivered only when exactly one question is waiting in that page. A gateway receipt, a
progress frame or an unfinished agent-to-agent frame SHALL leave the question waiting, and SAM's
template failure SHALL fail it.

#### Scenario: Another reader's answer is dropped

- **WHEN** an answer arrives naming an id this page did not issue
- **THEN** no waiting question receives it

#### Scenario: An answer with no id reaches the lone waiting question

- **WHEN** an answer arrives with no id and one question is waiting
- **THEN** that question receives it

#### Scenario: The gateway's receipt is not an answer

- **WHEN** a frame reading "Request received by gateway" arrives for a waiting question
- **THEN** the question keeps waiting

### Requirement: A question that is not answered in time fails and says so

A question SHALL fail when no answer or error arrives within the configured timeout, 40 seconds
unless `VITE_SAM_TIMEOUT_MS` says otherwise, and a later answer to it SHALL be discarded. A
question the reader stops SHALL fail as stopped and SHALL be forgotten.

#### Scenario: No reply inside the timeout

- **WHEN** nothing arrives for a question within the timeout
- **THEN** the panel says the agent did not answer within that many seconds

#### Scenario: A late answer is discarded

- **WHEN** the answer arrives after its question has timed out or been stopped
- **THEN** nothing is shown for it

### Requirement: The panel states whether the assistant can be asked, says why not, and never answers for it

The panel SHALL state in words whether the assistant is connected. When it is not, the panel
SHALL give the reason — `VITE_SAM_MODE` not `solace`, no broker address or user, an address that is
not a WebSocket address, or a session that failed to open — and a question sent SHALL be marked as
not sent, with the reason and a way to try again, and kept rather than lost. No answer SHALL be
shown that the agent did not send.

#### Scenario: A deployment with no Solace settings

- **WHEN** the page was built with no `VITE_SOLACE_URL`
- **THEN** the panel states *Not connected*, names the missing setting, and the rest of the
  application is unaffected

#### Scenario: An SMF address given to the page

- **WHEN** `VITE_SOLACE_URL` starts with `tcps://` or `tcp://`
- **THEN** the panel says a browser reaches the broker over WebSocket only and names `wss://`

#### Scenario: A question sent while not connected is not answered

- **WHEN** a question is sent while the assistant is not connected
- **THEN** the question is marked as not sent, with a way to try again, and no answer appears
