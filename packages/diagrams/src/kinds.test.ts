import { describe, expect, it } from "vitest";
import { diagramKind, diagramLang, DIAGRAM_LANGS, DIAGRAM_OPTION_IDS } from "./kinds";
import { renderDiagram, renderKind } from "./render";

describe("diagramKind", () => {
  it("always draws the standard diagrams", () => {
    expect(diagramKind("mermaid")).toBe("mermaid");
    expect(diagramKind("dot")).toBe("graphviz");
    expect(diagramKind("graphviz")).toBe("graphviz");
    expect(diagramKind("c4")).toBe("c4");
    expect(diagramKind("wavedrom")).toBe("wavedrom");
  });

  it("draws optional diagrams only when turned on", () => {
    expect(diagramKind("erd")).toBeUndefined();
    expect(diagramKind("erd", { erd: false })).toBeUndefined();
    expect(diagramKind("erd", { erd: true })).toBe("erd");
    expect(diagramKind("bob", { svgbob: true })).toBe("svgbob");
    expect(diagramKind("markmap", { mindmap: true })).toBe("mindmap");
    expect(diagramKind("gantt", "all")).toBe("gantt");
  });

  it("ignores case and unknown or inherited names", () => {
    expect(diagramKind("Mermaid")).toBe("mermaid");
    expect(diagramKind("ts")).toBeUndefined();
    expect(diagramKind("constructor", "all")).toBeUndefined();
    expect(diagramLang("toString")).toBeUndefined();
  });

  it("names an option id for every optional diagram", () => {
    for (const d of Object.values(DIAGRAM_LANGS)) if (d.option) expect(DIAGRAM_OPTION_IDS).toContain(d.option);
  });
});

describe("renderDiagram", () => {
  it("reports unknown languages and disabled options without throwing", async () => {
    expect(await renderDiagram("ts", "x")).toEqual({ ok: false, unsupported: true, error: "未対応の図: ts" });
    expect(await renderDiagram("flow", "a: b")).toEqual({
      ok: false,
      kind: "flow",
      unsupported: true,
      error: "オプション機能「flow」がオフです",
    });
    expect(await renderKind("nope" as never, "x")).toEqual({ ok: false, unsupported: true, error: "未対応の図: nope" });
  });

  it("returns the parser's error as a result", async () => {
    const r = await renderDiagram("wavedrom", "{ not json", {});
    expect(r.ok).toBe(false);
    expect(r).toMatchObject({ kind: "wavedrom" });
  });
});
