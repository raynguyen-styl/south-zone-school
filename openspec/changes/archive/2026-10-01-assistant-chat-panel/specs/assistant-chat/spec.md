## ADDED Requirements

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

### Requirement: The panel states whether the assistant is connected, and never answers for it

The panel SHALL state in words whether the assistant is connected. When it is not, a question
sent SHALL be marked as not sent, with the reason, and no answer SHALL be shown. The browser
SHALL hold no secret for the assistant; it SHALL ask only the platform's own API.

#### Scenario: No endpoint is configured

- **WHEN** the API has no assistant route, or there is no API
- **THEN** the panel states *Not connected* and the rest of the application is unaffected

#### Scenario: A question sent while not connected is not answered

- **WHEN** a question is sent while the assistant is not connected
- **THEN** the question is marked as not sent, with a way to try again, and no answer appears

#### Scenario: The bundle carries no assistant secret

- **WHEN** the built bundle is searched for the assistant platform's address or access token
- **THEN** neither is found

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

### Requirement: A question reaches the agent over the event mesh, and only its own answer comes back

The API SHALL relay each question to the agent by publishing it on the configured SAM request
topic with a fresh correlation id, and SHALL answer the browser with the reply that carries that
id from the response topic, or with the reason from the error topic. A reply carrying another
question's id SHALL NOT be delivered. A question with no reply within the timeout SHALL fail with
a sentence saying so. The broker's address and login SHALL come only from the API's environment,
and with none configured the assistant SHALL report itself not connected.

#### Scenario: The answer to this question comes back

- **WHEN** a question is asked and the agent publishes a reply echoing its correlation id
- **THEN** the panel shows that reply as the answer

#### Scenario: Another reader's answer is not delivered

- **WHEN** two questions are in flight and a reply arrives carrying the other one's id
- **THEN** it is not shown as the answer to this one

#### Scenario: The agent reports an error

- **WHEN** the agent publishes on the error topic for this question
- **THEN** the question is marked failed with the agent's reason and a way to try again

#### Scenario: The agent does not answer

- **WHEN** no reply arrives within the timeout
- **THEN** the question fails with a sentence saying the agent did not answer in time

#### Scenario: No broker configured

- **WHEN** the API has no broker address or login in its environment
- **THEN** the status route reports not connected and the panel says *Not connected*
