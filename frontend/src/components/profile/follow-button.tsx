import { Button } from "@/components/ui/button";

interface FollowButtonProps {
  isFollowing: boolean;
  onToggle: () => Promise<void>;
  disabled?: boolean;
}

export function FollowButton({ isFollowing, onToggle, disabled = false }: FollowButtonProps) {
  return (
    <Button variant={isFollowing ? "ghost" : "primary"} onClick={() => void onToggle()} disabled={disabled}>
      {isFollowing ? "Unfollow" : "Follow"}
    </Button>
  );
}
