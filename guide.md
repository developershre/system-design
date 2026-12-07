# Design Studio – Product Documentation

Version 1.0 · Text-to-system-design builder

## 1. Overview

Design Studio is a web app that turns a plain-language description of a product into an editable system architecture diagram. A person describes what their app does, the app (powered by Claude) explains how it works, proposes a complete architecture at three levels of complexity, and then lets the person reshape that architecture on an interactive drag-and-drop canvas.

**One-line pitch:** describe an app in words, get a system design, then redesign it visually.

### 1.1 Problem it solves

- Beginners do not know which components (cache, queue, load balancer, CDN) an app actually needs.
- Experienced developers lose time redrawing the same boxes-and-arrows diagrams from scratch.
- Most diagram tools draw what you tell them; they do not suggest what is missing.
- Static AI answers (text only) cannot be edited, connected or explored visually.

### 1.2 Target users

| User | What they get |
| --- | --- |
| Students and juniors | A guided, level-by-level view of how real systems grow from MVP to scale |
| Full-stack developers and freelancers | A fast first draft of an architecture to discuss with clients or teammates |
| Startup founders | A plain-English view of what building their idea involves |
| Interview candidates | Practice material for system design interviews |

### 1.3 Goals and non-goals

**Goals**

- Understand an app from free text and summarise how it works.
- Recommend an architecture with Easy, Medium and High detail levels.
- Let the user customize every module and connection.
- Provide a smooth drag, drop and connect editing experience.

**Non-goals (v1)**

- Generating deployable infrastructure code.
- Real-time multi-user collaboration.
- Cost estimation or load simulation.

## 2. Core Features

### 2.1 Text understanding

The user writes a short description of the app, for example: a hyperlocal marketplace where workers list skills, customers book them, pay online and chat. Claude reads the text and returns:

- **Summary:** two sentences on what the app does and who uses it.
- **Main flow:** 4 to 6 steps describing the key user and data journey.
- **Level notes:** one sentence each describing the focus of the Easy, Medium and High designs.
- **Components and links:** named modules with types, descriptions, levels and labelled connections.

### 2.2 Complexity levels (Easy, Medium, High)

One generated design is filtered by level instead of being three separate designs. Every module and connection carries a level from 1 to 3, and the toggle shows everything at or below the selected level.

| Level | Intent | Typical additions | Approx. size |
| --- | --- | --- | --- |
| Easy (1) | Simple MVP that works | Client, one backend service, one database, basic auth | 6 to 8 modules |
| Medium (2) | Scalable and reliable | Load balancer, API gateway, cache, message queue, notifications | +4 to 6 modules |
| High (3) | Large scale | CDN, search engine, read replicas, object storage, monitoring, async pipelines | +4 to 6 modules |

A connection is shown only when both of its endpoints are visible at the selected level.

### 2.3 Customization

Selecting a module opens the inspector, where the user can:

- Rename the module.
- Change its type (which changes its icon and column placement).
- Set the level from which it appears.
- Write free-form notes.
- Delete the module together with its connections.

Selecting a connection lets the user edit its label (for example REST, gRPC, events), reverse its direction, or delete it.

### 2.4 Interactive canvas

| Action | How |
| --- | --- |
| Move a module | Drag it anywhere on the canvas |
| Connect two modules | Drag the round handle on the right edge of a module onto another module |
| Add a module | Drag an item from the palette onto the canvas, or tap it to add near the top left of the visible area |
| Select | Click a module or a connection line |
| Deselect | Click empty canvas |
| Tidy up | Auto-layout button in the inspector when nothing is selected |

Connections are drawn as arrows that start and end on the module borders, with optional labels at the midpoint.

### 2.5 Module types

| Type | Icon | Typical role |
| --- | --- | --- |
| Client | 📱 | Web or mobile front end |
| CDN | 🌐 | Edge caching of static assets |
| Load balancer | ⚖️ | Spreads traffic across service instances |
| API gateway | 🚪 | Single entry point, routing, rate limiting |
| Auth | 🔐 | Login, tokens, permissions |
| Service | ⚙️ | Business logic (booking, payments, chat) |
| Cache | ⚡ | Fast reads for hot data |
| Queue | 📨 | Asynchronous work and event delivery |
| Search | 🔎 | Full-text and filtered search |
| Notifications | 🔔 | Push, SMS, email |
| Database | 🗄️ | Persistent relational or document data |
| Object storage | 📦 | Images, files, backups |
| Monitoring | 📊 | Logs, metrics, alerts |

## 3. User Guide

### 3.1 Quick start

1. Type or paste a description of your app into the text box.
2. Click **Generate design**. The first time, approve the prompt that lets the page use Claude.
3. Read the summary and flow shown under the text box.
4. Switch between **Easy**, **Medium** and **High** to see the design grow.
5. Drag modules into a layout you like, edit names and labels, add or remove pieces.

### 3.2 Writing a good description

Better descriptions produce more specific architectures. Include:

- **Who** uses the app (customers, workers, admins).
- **What** the main actions are (book, pay, chat, upload).
- **Special needs** such as real-time updates, large media, maps, offline use or payments.
- **Rough scale**, for example thousands of users in a few cities.

Example: *A hyperlocal marketplace for informal workers in Tier 2 Indian cities. Workers create profiles with skills and location; customers search nearby, book, pay through UPI and chat. Admins verify workers and handle disputes.*

### 3.3 Reading the diagram

- Columns run roughly left to right in request order: clients, edge and gateway, services, supporting systems (cache, queue, search, notifications), data stores, monitoring.
- An arrow shows the direction of the main call or data flow, and its label names the protocol or payload.
- Modules that appear only at higher levels are hidden until that level is selected.

### 3.4 Tips

- Start at Easy to confirm the design matches your idea, then move up.
- Add your own modules before switching level; custom modules default to Easy so they stay visible.
- Use connection labels to document protocols; they make the diagram self-explanatory.
- Run Auto-layout after adding many modules, then fine-tune by hand.

## 4. How It Works (Technical Overview)

### 4.1 Architecture

Design Studio is a single-page, client-side application delivered as one self-contained HTML file. It has no backend of its own.

| Layer | Responsibility |
| --- | --- |
| UI shell | Header with text input, level toggle and generate button; palette, canvas and inspector panels |
| Canvas | A scrollable stage holding absolutely positioned module elements and an SVG layer for connection lines |
| State | In-memory arrays of nodes and edges plus the selected level and current selection |
| AI layer | The Artifact runtime sample capability, which sends a prompt to Claude and returns parsed JSON |

### 4.2 Generation pipeline

1. The page validates that the description is long enough.
2. It builds a prompt containing the allowed module types, the required JSON shape, level rules and the user text.
3. Claude returns JSON; the page keeps only components that have an id and a name.
4. Each component becomes a node; each link whose two ends exist becomes an edge. Levels are clamped to 1 to 3.
5. Nodes are placed by an automatic column layout based on module type.
6. The view resets to Easy and renders.

### 4.3 Data model

**Node**

| Field | Type | Meaning |
| --- | --- | --- |
| id | string | Unique identifier |
| type | enum | One of the 13 module types |
| name | string | Display name, such as Booking Service |
| desc | string | Notes about the module's responsibility |
| level | 1, 2 or 3 | First level at which the node is visible |
| x, y | number | Canvas position in pixels |

**Edge**

| Field | Type | Meaning |
| --- | --- | --- |
| id | string | Unique identifier |
| from, to | string | Source and target node ids |
| label | string | Optional protocol or data description |
| level | 1, 2 or 3 | Level of the connection, driven by its endpoints |

**Generation response (JSON from Claude)**

```json
{
  "summary": "string",
  "flow": ["step 1", "step 2"],
  "notes": ["easy focus", "medium focus", "high focus"],
  "components": [{ "id": "api", "name": "Booking Service", "type": "service", "desc": "...", "level": 1 }],
  "links": [{ "from": "web", "to": "api", "label": "REST", "level": 1 }]
}
```

### 4.4 Rendering and interaction

- Modules are positioned divs; dragging uses pointer events with pointer capture, so it works with mouse, touch and pen.
- Connections are SVG lines. Each has a wide invisible hit line so thin arrows are easy to click.
- Connecting uses a temporary dashed line from the source handle; on release the page checks which module is under the pointer and creates the edge, rejecting self-links and duplicates.
- Dropping from the palette uses HTML5 drag and drop on desktop; tapping a palette item is the touch alternative.
- All text from Claude or the user is escaped before it enters markup.

### 4.5 Theming and responsiveness

- Colors are CSS variables that follow the viewer's light or dark mode.
- Below 800 px width the three-panel layout stacks: palette on top, canvas in the middle, inspector below.

## 5. Limitations (v1)

- Designs live in memory only; reloading the page discards them.
- There is no export (image, Mermaid or JSON).
- Hidden higher-level modules keep their positions from the initial layout, so the Easy view can show gaps.
- Generation quality depends on how specific the description is; the output is a starting point, not a verified production design.
- Level filtering is per module; there is no separate layout per level.
- Palette drag and drop is mouse-oriented; touch users tap to add.

## 6. Roadmap

| Priority | Feature | Value |
| --- | --- | --- |
| 1 | Save and load designs | Keep work between visits |
| 2 | Export to PNG, SVG, Mermaid and JSON | Share and embed designs in docs and READMEs |
| 3 | AI design review | Finds bottlenecks, single points of failure and missing pieces |
| 4 | Low-level design mode | Database schemas, API endpoints and sequence diagrams per module |
| 5 | Per-level auto-layout | Compact diagrams at every level |
| 6 | Shared designs and comments | Review with teammates or clients |
| 7 | Templates | Start from common systems such as chat, e-commerce, ride sharing |
| 8 | Undo and redo, zoom and pan | Comfortable editing of large diagrams |

## 7. Troubleshooting

| Problem | Likely cause | Fix |
| --- | --- | --- |
| Message says AI analysis is not available | The page is opened where the Claude capability is not provided | Open the published link inside Claude, or build manually from the palette |
| Message says permission was declined | The consent prompt was dismissed | Click Generate again and approve |
| Message says it could not generate a design | Invalid or empty model output, or a transient error | Retry, or add more detail to the description |
| A module seems missing | It belongs to a higher level | Switch to Medium or High |
| Two modules overlap | Manual moves or newly revealed modules | Click empty canvas, then Auto-layout |
| A connection will not create | The drop was not on a module, or the link already exists | Release the handle directly over the target module |

## 8. Glossary

- **API gateway:** a single front door that routes requests, checks auth and applies rate limits.
- **CDN:** a network of edge servers that cache static content close to users.
- **Load balancer:** distributes incoming traffic across several instances of a service.
- **Message queue:** a buffer that lets work be processed asynchronously and reliably.
- **Read replica:** a copy of a database used to serve read traffic.
- **MVP:** the smallest version of a product that delivers value.
- **Single point of failure:** a component whose failure takes the whole system down.

## 9. Live App

Published page: https://claude.ai/artifact/4GYXbd2K5tuSi3QA61gnRz
