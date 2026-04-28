import { NextResponse } from "next/server";
import { generateTitleCandidatesOnServer } from "@/lib/creation/server-workflow-service";
import type { CreationEvent } from "@/lib/creation/types";

export async function POST(request: Request) {
  const input = (await request.json()) as {
    topic?: string;
    style?: string;
  };

  const events: CreationEvent[] = [];
  const result = await generateTitleCandidatesOnServer(
    {
      topic: input.topic ?? "",
      style: input.style ?? "",
    },
    (event) => events.push(event),
  );

  return NextResponse.json({
    source: result.source,
    data: result.data,
    events,
  });
}
