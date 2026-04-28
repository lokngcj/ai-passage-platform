import { streamArticleOnServer } from "@/lib/creation/server-workflow-service";
import type { CreationEvent, OutlineSection } from "@/lib/creation/types";

function encodeLine(value: unknown) {
  return `${JSON.stringify(value)}\n`;
}

export async function POST(request: Request) {
  const input = (await request.json()) as {
    topic?: string;
    style?: string;
    direction?: string;
    selectedTitle?: string;
    outline?: OutlineSection[];
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (value: unknown) => {
        controller.enqueue(encoder.encode(encodeLine(value)));
      };

      try {
        const result = await streamArticleOnServer(
          {
            topic: input.topic ?? "",
            style: input.style ?? "",
            direction: input.direction ?? "",
            selectedTitle: input.selectedTitle ?? "",
            outline: input.outline ?? [],
          },
          {
            onEvent: (event: CreationEvent) => {
              send({
                type: "event",
                event,
              });
            },
            onMarkdownDelta: (delta) => {
              send({
                type: "markdown_delta",
                delta,
              });
            },
          },
        );

        send({
          type: "article",
          source: result.source,
          article: result.data,
        });
      } catch (error) {
        console.error("[api/workflow/article] streaming failed.", error);
        send({
          type: "error",
          message: "Article generation failed.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Cache-Control": "no-cache, no-transform",
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "X-Accel-Buffering": "no",
    },
  });
}
