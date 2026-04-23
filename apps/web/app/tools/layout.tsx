import React from "react";
import { MoreTools } from "@/components/MoreTools";

export default function ToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      <div className="flex-1">
        {children}
      </div>
      <MoreTools />
    </div>
  );
}
