import type { Metadata } from "next";
import MessagesClient from "./MessagesClient";

export const metadata: Metadata = {
  title: "Messages",
  description: "Hiring rooms, community rooms and direct messages for Roblox studios and developers on Spawn.",
};

export default function MessagesPage() {
  return <MessagesClient />;
}
