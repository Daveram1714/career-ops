# CareerOps

CareerOps is a job search dashboard with a remote MCP endpoint. The MCP server exposes the job listings, profile, and application tracker already stored by this workspace.

## MCP tools

- `search_jobs`: search saved listings by keywords and minimum match score.
- `get_profile`: read the profile used for matching.
- `track_application`: add an application to the dashboard.

`search_jobs` searches the listings in `data.json`; it does not crawl live job sites. Configure a live job source separately before expecting up-to-date external listings.

## Run locally

Create a random bearer token and add it to `.env.local`:

```env
CAREEROPS_MCP_TOKEN=replace-with-a-long-random-secret
```

Start the app:

```bash
npm install
npm run dev
```

The MCP endpoint is `http://localhost:3000/api/mcp`. It uses MCP Streamable HTTP and requires `Authorization: Bearer <CAREEROPS_MCP_TOKEN>` for MCP requests. A GET request returns endpoint information; tool operations use JSON-RPC POST requests.

## Connect a remote deployment

Deploy this app to a public HTTPS host, set `CAREEROPS_MCP_TOKEN` in the host's environment, and add the deployed `/api/mcp` URL as a remote MCP server in a compatible MCP client. Configure the client with the same bearer token. Do not commit `.env.local` or expose the token in browser code.

Application changes are persisted to `data.json`, consistent with the existing dashboard API. For production deployments with ephemeral filesystems or multiple instances, replace this file storage with a shared database before relying on durable writes.
