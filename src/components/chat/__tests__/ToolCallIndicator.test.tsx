import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallIndicator } from "../ToolCallIndicator";
import type { ToolInvocation } from "ai";

afterEach(() => {
  cleanup();
});

test("shows in-progress create label with spinner", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/components/Card.jsx" },
    state: "call",
  };

  const { container } = render(
    <ToolCallIndicator toolInvocation={toolInvocation} />
  );

  expect(screen.getByText("Creating Card.jsx")).toBeDefined();
  expect(container.querySelector(".animate-spin")).not.toBeNull();
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("shows done create label with green dot", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/components/Card.jsx" },
    state: "result",
    result: "File created: /components/Card.jsx",
  };

  const { container } = render(
    <ToolCallIndicator toolInvocation={toolInvocation} />
  );

  expect(screen.getByText("Created Card.jsx")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).not.toBeNull();
  expect(container.querySelector(".animate-spin")).toBeNull();
});

test("shows in-progress and done labels for str_replace", () => {
  const inProgress: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "str_replace", path: "/App.jsx" },
    state: "call",
  };
  const { rerender } = render(
    <ToolCallIndicator toolInvocation={inProgress} />
  );
  expect(screen.getByText("Editing App.jsx")).toBeDefined();

  const done: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "str_replace", path: "/App.jsx" },
    state: "result",
    result: "Replaced 1 occurrence(s)",
  };
  rerender(<ToolCallIndicator toolInvocation={done} />);
  expect(screen.getByText("Edited App.jsx")).toBeDefined();
});

test("shows in-progress and done labels for insert", () => {
  const inProgress: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "insert", path: "/lib/utils.ts" },
    state: "call",
  };
  const { rerender } = render(
    <ToolCallIndicator toolInvocation={inProgress} />
  );
  expect(screen.getByText("Inserting into utils.ts")).toBeDefined();

  const done: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "insert", path: "/lib/utils.ts" },
    state: "result",
    result: "Text inserted",
  };
  rerender(<ToolCallIndicator toolInvocation={done} />);
  expect(screen.getByText("Inserted into utils.ts")).toBeDefined();
});

test("shows done label for view", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "view", path: "/README.md" },
    state: "result",
    result: "1\t# Title",
  };

  render(<ToolCallIndicator toolInvocation={toolInvocation} />);

  expect(screen.getByText("Viewed README.md")).toBeDefined();
});

test("shows in-progress undo_edit label", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "undo_edit", path: "/App.jsx" },
    state: "call",
  };

  render(<ToolCallIndicator toolInvocation={toolInvocation} />);

  expect(screen.getByText("Undoing last edit to App.jsx")).toBeDefined();
});

test("shows undo_edit as not supported when the truthy error result lands", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "undo_edit", path: "/App.jsx" },
    state: "result",
    result: "Error: undo_edit command is not supported in this version.",
  };

  render(<ToolCallIndicator toolInvocation={toolInvocation} />);

  expect(screen.getByText("Undo not supported for App.jsx")).toBeDefined();
});

test("shows in-progress and done labels for file_manager delete", () => {
  const inProgress: ToolInvocation = {
    toolCallId: "1",
    toolName: "file_manager",
    args: { command: "delete", path: "/components/OldButton.jsx" },
    state: "call",
  };
  const { rerender } = render(
    <ToolCallIndicator toolInvocation={inProgress} />
  );
  expect(screen.getByText("Deleting OldButton.jsx")).toBeDefined();

  const done: ToolInvocation = {
    toolCallId: "1",
    toolName: "file_manager",
    args: { command: "delete", path: "/components/OldButton.jsx" },
    state: "result",
    result: { success: true, message: "Successfully deleted" },
  };
  rerender(<ToolCallIndicator toolInvocation={done} />);
  expect(screen.getByText("Deleted OldButton.jsx")).toBeDefined();
});

test("shows in-progress and done labels for file_manager rename with new_path", () => {
  const inProgress: ToolInvocation = {
    toolCallId: "1",
    toolName: "file_manager",
    args: {
      command: "rename",
      path: "/components/Old.jsx",
      new_path: "/components/New.jsx",
    },
    state: "call",
  };
  const { rerender } = render(
    <ToolCallIndicator toolInvocation={inProgress} />
  );
  expect(screen.getByText("Renaming Old.jsx to New.jsx")).toBeDefined();

  const done: ToolInvocation = {
    toolCallId: "1",
    toolName: "file_manager",
    args: {
      command: "rename",
      path: "/components/Old.jsx",
      new_path: "/components/New.jsx",
    },
    state: "result",
    result: { success: true, message: "Successfully renamed" },
  };
  rerender(<ToolCallIndicator toolInvocation={done} />);
  expect(screen.getByText("Renamed Old.jsx to New.jsx")).toBeDefined();
});

test("rename without new_path yet (mid-stream) omits the 'to' clause", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "file_manager",
    args: { command: "rename", path: "/components/Old.jsx" },
    state: "partial-call",
  };

  render(<ToolCallIndicator toolInvocation={toolInvocation} />);

  expect(screen.getByText("Renaming Old.jsx")).toBeDefined();
});

test("extracts only the basename from a nested path", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/src/components/ui/Card.tsx" },
    state: "call",
  };

  render(<ToolCallIndicator toolInvocation={toolInvocation} />);

  const label = screen.getByText("Creating Card.tsx");
  expect(label).toBeDefined();
  expect(label.textContent).not.toContain("src/components");
});

test("falls back gracefully when args is empty", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "asdf",
    toolName: "str_replace_editor",
    args: {},
    state: "result",
    result: "Success",
  };

  render(<ToolCallIndicator toolInvocation={toolInvocation} />);

  expect(screen.getByText("Updated a file")).toBeDefined();
});

test("falls back to raw tool name for unrecognized tools", () => {
  const inProgress = {
    toolCallId: "1",
    toolName: "mystery_tool",
    args: {},
    state: "call",
  } as unknown as ToolInvocation;
  const { rerender } = render(
    <ToolCallIndicator toolInvocation={inProgress} />
  );
  expect(screen.getByText("Running mystery_tool")).toBeDefined();

  const done = {
    toolCallId: "1",
    toolName: "mystery_tool",
    args: {},
    state: "result",
    result: "done",
  } as unknown as ToolInvocation;
  rerender(<ToolCallIndicator toolInvocation={done} />);
  expect(screen.getByText("Ran mystery_tool")).toBeDefined();
});

test("treats a falsy result as still in-progress", () => {
  const toolInvocation: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/App.jsx" },
    state: "result",
    result: "",
  };

  const { container } = render(
    <ToolCallIndicator toolInvocation={toolInvocation} />
  );

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  expect(container.querySelector(".animate-spin")).not.toBeNull();
});

test("handles partial-call state with incomplete args", () => {
  const toolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "create" },
    state: "partial-call",
  } as unknown as ToolInvocation;

  render(<ToolCallIndicator toolInvocation={toolInvocation} />);

  expect(screen.getByText("Creating a file")).toBeDefined();
});
