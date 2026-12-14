import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const dataPath = path.join(process.cwd(), "data.json");

async function loadData() {
  return JSON.parse(await readFile(dataPath, "utf8")) as Record<string, unknown>;
}

export async function GET() {
  try {
    return NextResponse.json(await loadData());
  } catch {
    return NextResponse.json({ error: "Unable to read dashboard data." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const updates = await request.json() as Record<string, unknown>;
    const current = await loadData();
    const allowed = ["applications", "jobs", "companies", "profile"];
    for (const key of allowed) {
      if (key in updates) current[key] = updates[key];
    }
    await writeFile(dataPath, `${JSON.stringify(current, null, 2)}\n`, "utf8");
    return NextResponse.json(current);
  } catch {
    return NextResponse.json({ error: "Unable to update dashboard data." }, { status: 400 });
  }
}
