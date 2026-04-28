import { mockCreationAgents } from "@/lib/agents/mock-agents";
import type { CreationAgentSet } from "@/lib/agents/types";
import type { CreationWorkflow } from "./types";

export function createCreationWorkflow(agents: CreationAgentSet): CreationWorkflow {
  return {
    async generateTitleCandidates(input, onEvent) {
      const output = await agents.titleAgent.run(input, { onEvent });
      return output.candidates;
    },

    async generateOutline(input, onEvent) {
      const output = await agents.outlineAgent.run(input, { onEvent });
      return output.outline;
    },

    async generateArticle(input, onEvent) {
      const writerOutput = await agents.writerAgent.run(input, { onEvent });
      const plannerOutput = await agents.imagePlannerAgent.run(
        { markdown: writerOutput.markdown },
        { onEvent },
      );
      const resolverOutput = await agents.imageResolverAgent.run(
        { requirements: plannerOutput.requirements },
        { onEvent },
      );

      return {
        markdown: writerOutput.markdown,
        imageAssets: resolverOutput.imageAssets,
      };
    },
  };
}

export const mockCreationWorkflow = createCreationWorkflow(mockCreationAgents);
