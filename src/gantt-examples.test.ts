import { describe, expect, it } from "vitest";
import { parseGantt, scheduleGantt } from "@mazume-tech-club/diagrams/gantt";
import helpSource from "./help/help.md?raw";
import skillSource from "./help/skill.md?raw";

// ヘルプとスキルに載せたガントチャートの例が、警告なしで日程を組めること
describe("documented examples", () => {
  it("help.md and skill.md examples schedule without errors or warnings", () => {
    for (const source of [helpSource, skillSource]) {
      const blocks = [...source.matchAll(/```gantt\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
      expect(blocks.length).toBeGreaterThan(0);
      for (const b of blocks) {
        const plan = scheduleGantt(parseGantt(b));
        expect(plan.items.filter((i) => i.type === "task" && i.warning)).toEqual([]);
      }
    }
  });
});
