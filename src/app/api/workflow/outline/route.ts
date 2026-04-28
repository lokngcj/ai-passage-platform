import { NextResponse } from "next/server";
import { generateOutlineOnServer } from "@/lib/creation/server-workflow-service";
import type { CreationEvent } from "@/lib/creation/types";

export async function POST(request: Request) {
  const input = (await request.json()) as {
    topic?: string;
    style?: string;
    direction?: string;
    selectedTitle?: string;
  };

  const events: CreationEvent[] = [];
  const result = await generateOutlineOnServer(
    {
      topic: input.topic ?? "",
      style: input.style ?? "",
      direction: input.direction ?? "",
      selectedTitle: input.selectedTitle ?? "",
    },
    (event) => events.push(event),
  );

  return NextResponse.json({
    source: result.source,
    data: result.data,
    events,
  });
}
