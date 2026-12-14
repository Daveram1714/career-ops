import { randomUUID, timingSafeEqual } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

type Job = {
  id: string;
  title: string;
  company: string;
  place: string;
  tags: string[];
  match: number;
};

type Application = {
  id: string;
  company: string;
  role: string;
  place: string;
  date: string;
  stage: "Applied" | "Interview" | "Shortlisted" | "Offer" | "Rejected";
};

type DashboardData = {
  profile: Record<string, unknown>;
  jobs: Job[];
  applications: Application[];
  companies: string[];
};

const dataPath = path.join(process.cwd(), "data.json");
const stages = ["Applied", "Interview", "Shortlisted", "Offer", "Rejected"] as const;

async function loadData(): Promise<DashboardData> {
  return JSON.parse(await readFile(dataPath, "utf8")) as DashboardData;
}

function isAuthorized(request: Request) {
  const expected = process.env.CAREEROPS_MCP_TOKEN;
  if (!expected) return false;
  const authorization = request.headers.get("authorization") ?? "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

function rpcError(id: unknown, code: number, message: string) {
  return Response.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
}

function toolResult(id: unknown, value: unknown, isError = false) {
  return Response.json({
    jsonrpc: "2.0",
    id,
    result: {
      content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
      structuredContent: value,
      ...(isError ? { isError: true } : {}),
    },
  });
}

const tools = [
  {
    name: "search_jobs",
    description: "Search the jobs currently available in this CareerOps workspace. Returns saved job listings and their existing match scores.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to match against job title, company, location, and skills." },
        min_match: { type: "number", minimum: 0, maximum: 100, description: "Only return jobs at or above this match score." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_profile",
    description: "Get the CareerOps profile and skills used to personalize job matching.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "track_application",
    description: "Add a job application to the CareerOps application tracker.",
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string", minLength: 1 },
        role: { type: "string", minLength: 1 },
        place: { type: "string", description: "Job location; optional." },
        stage: { type: "string", enum: stages, description: "Application stage; defaults to Applied." },
      },
      required: ["company", "role"],
      additionalProperties: false,
    },
  },
];

export async function GET() {
  return Response.json({ name: "CareerOps MCP", version: "1.0.0", endpoint: "/api/mcp", protocol: "MCP Streamable HTTP" });
}

export async function POST(request: Request) {
  if (!process.env.CAREEROPS_MCP_TOKEN) {
    return Response.json({ error: "CareerOps MCP is not configured. Set CAREEROPS_MCP_TOKEN." }, { status: 503 });
  }
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  }

  let message: Record<string, unknown>;
  try {
    message = await request.json() as Record<string, unknown>;
  } catch {
    return rpcError(null, -32700, "Parse error");
  }

  const id = message.id;
  const method = message.method;
  if (typeof method !== "string") return rpcError(id, -32600, "Invalid Request");

  // MCP notifications have no id and do not receive a JSON-RPC response.
  if (id === undefined && method.startsWith("notifications/")) return new Response(null, { status: 202 });

  if (method === "initialize") {
    return Response.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "careerops", version: "1.0.0" },
      },
    });
  }
  if (method === "ping") return Response.json({ jsonrpc: "2.0", id, result: {} });
  if (method === "tools/list") return Response.json({ jsonrpc: "2.0", id, result: { tools } });
  if (method !== "tools/call") return rpcError(id, -32601, `Method not found: ${method}`);

  const params = message.params as { name?: unknown; arguments?: unknown } | undefined;
  const args = params?.arguments as Record<string, unknown> | undefined;
  try {
    const data = await loadData();
    if (params?.name === "get_profile") return toolResult(id, data.profile);

    if (params?.name === "search_jobs") {
      const query = typeof args?.query === "string" ? args.query.trim().toLowerCase() : "";
      const minMatch = typeof args?.min_match === "number" ? args.min_match : 0;
      const matches = data.jobs.filter((job) => {
        const searchable = `${job.title} ${job.company} ${job.place} ${job.tags.join(" ")}`.toLowerCase();
        return job.match >= minMatch && (!query || searchable.includes(query));
      });
      return toolResult(id, { count: matches.length, jobs: matches });
    }

    if (params?.name === "track_application") {
      const company = typeof args?.company === "string" ? args.company.trim() : "";
      const role = typeof args?.role === "string" ? args.role.trim() : "";
      if (!company || !role) return toolResult(id, { error: "company and role are required." }, true);
      const stage = typeof args?.stage === "string" && stages.includes(args.stage as typeof stages[number])
        ? args.stage as Application["stage"]
        : "Applied";
      const application: Application = {
        id: randomUUID(),
        company,
        role,
        place: typeof args?.place === "string" && args.place.trim() ? args.place.trim() : "Location not set",
        date: new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date()),
        stage,
      };
      data.applications.unshift(application);
      if (!data.companies.includes(company)) data.companies.push(company);
      await writeFile(dataPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
      return toolResult(id, { saved: true, application });
    }

    return rpcError(id, -32602, "Unknown tool");
  } catch {
    return toolResult(id, { error: "CareerOps could not complete the requested operation." }, true);
  }
}
