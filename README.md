# Amadeus Chat

A lightweight chat application built for local exploration and experimentation with AI-assisted conversations.

## Overview

This project provides a simple chat interface and supporting client/server logic for exchanging messages in a streamlined, developer-friendly setup. It is designed to be easy to run, easy to extend, and suitable for experimenting with conversational flows, prompts, and UI behavior.

## Features

- Clean chat experience with a minimal user interface
- Message-based interaction flow
- Easy local setup for development
- Extensible structure for adding new chat capabilities
- ComfyUI image generation with selectable checkpoints, positive prompts, and negative prompts
- Suitable for prototyping and experimentation

## Project Structure

```text
Amadeus/
├── models/                  # Local AI models
├── output/                  # Generated output
│
├── server/                   # Backend (Node.js + TypeScript)
│   ├── classes/              # Shared classes
│   ├── db/                   # Database layer
│   │   └── migrations/       # SQL schema migrations
│   ├── http/                 # HTTP route handlers
│   ├── ai/                   # AI model integration
│   ├── ai.ts                 # AI model management
│   ├── backups.ts            # Database backup management
│   ├── comfyui.ts            # ComfyUI integration
│   ├── config.ts             # Environment and server configuration
│   ├── data-encryption.ts    # User data encryption
│   ├── logger.ts             # Application logging
│   ├── protocol.ts           # Communication protocol
│   ├── websocket.ts          # WebSocket communication
│   └── index.ts              # Backend entry point
│
├── web/                      # Frontend (Vue + TypeScript)
│   ├── public/               # Static assets
│   └── src/
│       ├── components/       # Reusable UI components
│       │   ├── admin/        # Administration panels
│       │   ├── chat/         # Chat interface components
│       │   └── common/       # Shared components
│       ├── composables/      # Reusable Vue composition logic
│       ├── locales/          # Localization
│       ├── router/           # Application routing
│       ├── services/         # API and frontend services
│       ├── stores/           # Pinia state management
│       │   └── ollama/       # Ollama store files
│       ├── types/            # Frontend TypeScript definitions
│       ├── views/            # Application pages
│       ├── App.vue           # Root Vue component
│       └── main.ts           # Frontend entry point
│
├── API.md                    # API documentation
├── compose.yml               # Docker Compose configuration
├── .env.example              # Environment configuration template
├── LICENSE
└── readme.md
```

## Getting Started

### Prerequisites

- Docker and Docker Compose
- A modern web browser

### Installation

The server loads the ignored runtime configuration from
`server/ai/tools/tools-config/tools.yml`. If that file is missing or empty, it
uses the example configuration. To customize the available tools, create the
runtime file from the example:

```bash
cp server/ai/tools/tools-config/tools.example.yml server/ai/tools/tools-config/tools.yml
```

The Docker image creates an empty `tools.yml` placeholder and includes the
example configuration. Docker Compose mounts the configuration directory
read-only, so the image builds even when the ignored runtime file is absent.
After editing `tools.yml`, the deployment owner can recreate the server:

```bash
docker compose up -d --force-recreate server
```

Recreating the container starts a fresh healthcheck grace period, five minutes
by default. Set `SERVER_HEALTHCHECK_START_PERIOD` in `.env` to adjust it.

Configure MCP servers under `mcp_servers`. Existing entries default to
`transport: stdio` and define a pinned npm package, command, and arguments.
The installer installs these packages into an isolated `.mcp-tools` directory,
disables package lifecycle scripts, and verifies each package against its
configured SHA-512 integrity value. Matching packages are reused; package
changes trigger a reinstall.

For remote MCP servers, set `transport: http`, provide the server's Streamable
HTTP `url`, and optionally add request `headers`. Header values can reference
environment variables with `${NAME}`; the variable must be available in the
server container environment. For example, the commented Home Assistant entry
uses `http://homeassistant:8123/api/mcp` and `HOME_ASSISTANT_MCP_TOKEN`.
Home Assistant may require interactive OAuth; this client currently supports
static headers but does not complete an OAuth authorization flow.

Set `allowed_tools` to a list to restrict tools, or leave it `null` to expose
all tools reported by the MCP server. `evidence_tools` and
`normalize_url_arguments` customize tool-loop behavior. For stdio browser
integrations, `browser_engines` can request a supported browser; Playwright
then installs the browser and required OS packages during startup. This
optional setup requires network access and permission to install system
packages, and can delay the server becoming healthy on first start. Set the
server's `enabled` value to `false` to skip connection or installation.

Treat this configuration as privileged: enabled stdio servers execute
configured commands inside the server container, and HTTP servers can perform
actions allowed by their remote account.

Build and start the application with Docker Compose:

```bash
docker compose up --build
```

### Development

The application runs inside Docker. Start the development services with:

```bash
docker compose up
```

Then open the local URL shown in the terminal.

## Scripts

Common Docker commands include:

```bash
docker compose up --build
docker compose down
docker compose logs -f
```

## Configuration

Copy `.env.example` to `.env` and set the required database and ComfyUI web credentials.
Generate `DATA_ENCRYPTION_KEY` with `openssl rand -base64 32`; keep it stable
and secret, because losing or changing it makes encrypted user data unavailable.
Set `VITE_NOVELTY=true` in `.env` to include the novelty languages in the web
language selector. This is applied during the web image build, so rebuild the
web service after changing it with `docker compose up --build web`.
Set `VITE_DEVELOPMENT_NOTICE=false` in `.env` to disable the startup
development notice for everyone using the deployment. This is also applied
during the web image build, so rebuild the web service after changing it.
The server connects to ComfyUI through `COMFYUI_BASE_URL` (the Compose default is
`http://comfyui:8188`). `COMFYUI_NEGATIVE_PROMPT` provides the administrator's
negative prompt for administration purposes; the user can still add some.

Set `SERVER_BIND_ADDRESS` in `.env` to control which host interfaces publish the
server port. Use `0.0.0.0` (the default) to allow LAN connections, or
`127.0.0.1` to make the port accessible only from the host machine. Keep
`SERVER_PORT` to choose the host port. Recreate the service after changing the
setting with `docker compose up -d`.
This controls direct access to the server's published port. `WEB_PORT` is a
separate port and the web service proxies `/api` requests to the server; bind
the web port to localhost as well if you also want to prevent LAN access to the
API through that proxy.

Server logs are structured JSON written to standard output by Pino. Set
`LOG_LEVEL` to `fatal`, `error`, `warn`, `info` (default), `debug`, or `trace` to
adjust verbosity. The same events are stored in the `server_logs` PostgreSQL
table and deleted after 30 days. Persisted records include only the log level,
timestamp, event name, and an allowlist of operational metadata; request bodies,
chat content, credentials, tokens, and browser tool arguments/results are not
stored.

The REST API is limited to 120 requests per client IP per 60 seconds by
default. Set `RATE_LIMIT_MAX_REQUESTS` and `RATE_LIMIT_WINDOW_MS` in `.env` to
change the limit; set `RATE_LIMIT_MAX_REQUESTS=0` to disable it. If deploying
behind a trusted reverse proxy, set `TRUST_PROXY=true` to use its
`X-Forwarded-For` client address; only do so when direct access to the server is
blocked and the proxy sanitizes that header. The limiter is in-memory and
applies independently in each server process.

## Server API

See [API.md](./API.md) for the HTTP and WebSocket endpoint reference, including
authentication, request/response schemas, upload behavior, and examples.

The chat composer always shows the ComfyUI checkpoint selector. The selected chat
model decides whether each request is ordinary conversation or image generation.
For image requests it extracts and improves the positive prompt, separates negative
prompt terms, and sends the result to ComfyUI. The user only needs to describe what
they want naturally.

## Kubernetes

This project also provides [Kubernetes configuration files](./kubernetes/). Please note that these configurations have not yet been tested and should be considered experimental.

## Contributing

Contributions are welcome. For small changes, open a pull request with a clear description of the update. For larger changes, consider discussing the design and architecture before implementation.

## License

This project is provided as-is for learning, experimentation, and development purposes.

## Notes

This project is intentionally modular and easy to adapt. If you are using it as a foundation for a production chat experience, review security, authentication, and deployment considerations before exposing it publicly.
