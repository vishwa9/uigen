"use client";

import { Loader2 } from "lucide-react";
import type { ToolInvocation } from "ai";

interface ToolCallIndicatorProps {
  toolInvocation: ToolInvocation;
}

interface ToolArgs {
  command?: string;
  path?: string;
  new_path?: string;
}

function basename(path?: string): string {
  if (!path) return "a file";
  const trimmed = path.replace(/\/+$/, "");
  const parts = trimmed.split("/");
  return parts[parts.length - 1] || "a file";
}

function getLabel(toolInvocation: ToolInvocation, isDone: boolean): string {
  const args = (toolInvocation.args ?? {}) as ToolArgs;
  const file = basename(args.path);

  if (toolInvocation.toolName === "str_replace_editor") {
    switch (args.command) {
      case "create":
        return isDone ? `Created ${file}` : `Creating ${file}`;
      case "str_replace":
        return isDone ? `Edited ${file}` : `Editing ${file}`;
      case "insert":
        return isDone ? `Inserted into ${file}` : `Inserting into ${file}`;
      case "view":
        return isDone ? `Viewed ${file}` : `Viewing ${file}`;
      case "undo_edit":
        // The server always returns an error string for undo_edit (unsupported),
        // and that string is truthy, so isDone is true even though it failed —
        // phrase the "done" state as "not supported" rather than claiming success.
        return isDone
          ? `Undo not supported for ${file}`
          : `Undoing last edit to ${file}`;
      default:
        return isDone ? `Updated ${file}` : `Working on ${file}`;
    }
  }

  if (toolInvocation.toolName === "file_manager") {
    switch (args.command) {
      case "delete":
        return isDone ? `Deleted ${file}` : `Deleting ${file}`;
      case "rename": {
        if (!args.new_path) {
          return isDone ? `Renamed ${file}` : `Renaming ${file}`;
        }
        const newFile = basename(args.new_path);
        return isDone
          ? `Renamed ${file} to ${newFile}`
          : `Renaming ${file} to ${newFile}`;
      }
      default:
        return isDone ? `Updated ${file}` : `Working on ${file}`;
    }
  }

  return isDone
    ? `Ran ${toolInvocation.toolName}`
    : `Running ${toolInvocation.toolName}`;
}

export function ToolCallIndicator({ toolInvocation }: ToolCallIndicatorProps) {
  const isDone = toolInvocation.state === "result" && !!toolInvocation.result;
  const label = getLabel(toolInvocation, isDone);

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isDone ? (
        <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
      ) : (
        <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
