## REMOVED Requirements

### Requirement: The panel states whether the assistant is connected, and never answers for it

**Reason**: It required that the browser hold no secret for the assistant and ask only the
platform's own API, and one of its scenarios was that the bundle carries no assistant secret. Since
Ray's direction of 30 September 2026 the page asks the agent over its own Solace session, as
`changi-terminal-demo` does, and its broker login is compiled into the bundle.

**Migration**: Replaced by *The panel states whether the assistant can be asked, says why not, and
never answers for it*, which keeps the not-connected and not-sent behaviour and states the reasons
the page itself can give.

### Requirement: A question reaches the agent over the event mesh, and only its own answer comes back

**Reason**: It specified the API's relay — the API publishing the question and answering the
browser — which `assistant-direct-to-mesh` removes.

**Migration**: Replaced by *The page asks the agent over the event mesh itself*, *Only a question's
own answer is delivered to it* and *A question that is not answered in time fails and says so*,
which keep its topic triple, its correlation and its timeout, with the page in the API's place.

## ADDED Requirements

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
