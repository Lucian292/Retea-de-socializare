"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { ConnectionsPage } from "@/components/profile/connections-page";

export default function FollowersPage() {
  const params = useParams<{ username: string }>();
  const username = useMemo(() => params.username, [params.username]);

  return <ConnectionsPage username={username} mode="followers" />;
}
