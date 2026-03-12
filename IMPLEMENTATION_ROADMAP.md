# Implementation Roadmap: Priority Fixes

> Planning snapshot: this roadmap was created as a historical planning artifact.
> Some items may already be implemented. Check README.md and the current codebase before using this as the source of truth.

**Based on Full-Stack Audit**  
**Generated:** March 12, 2026

---

## PRIORITY 1: Critical Frontend Features (Week 1)

### 1.1 Add Post Edit & Delete Service Methods

**File:** `frontend/src/services/posts-service.ts`

**Add these methods:**
```typescript
editPost: (postId: string, payload: { content?: string; visibility: PostVisibility }) =>
  apiRequest<Post>(`/api/v1/posts/${postId}`, {
    method: "PUT",
    body: payload,
  }),

deletePost: (postId: string) =>
  apiRequest<void>(`/api/v1/posts/${postId}`, {
    method: "DELETE",
  }),
```

**Status:** Backend endpoint exists; just need frontend service wrapper

---

### 1.2 Add Comment Service Methods

**File:** `frontend/src/services/posts-service.ts`

**Add these methods:**
```typescript
editComment: (commentId: string, content: string) =>
  apiRequest<void>(`/api/v1/comments/${commentId}`, {
    method: "PUT",
    body: { content },
  }),

deleteComment: (commentId: string) =>
  apiRequest<void>(`/api/v1/comments/${commentId}`, {
    method: "DELETE",
  }),

likeComment: (commentId: string) =>
  apiRequest<void>(`/api/v1/comments/${commentId}/like`, {
    method: "POST",
  }),

unlikeComment: (commentId: string) =>
  apiRequest<void>(`/api/v1/comments/${commentId}/like`, {
    method: "DELETE",
  }),

getReplies: (commentId: string, page = 1, pageSize = 20) =>
  apiRequest<PaginatedResult<Comment>>(
    `/api/v1/comments/${commentId}/replies?page=${page}&pageSize=${pageSize}`
  ),
```

**Current Gap:** Backend has these; frontend not exposing them

---

### 1.3 Add User Service Methods (Blocking & Followers)

**File:** `frontend/src/services/users-service.ts`

**Add these methods:**
```typescript
blockUser: (userId: string) =>
  apiRequest<void>(`/api/v1/users/${userId}/block`, {
    method: "POST",
  }),

unblockUser: (userId: string) =>
  apiRequest<void>(`/api/v1/users/${userId}/block`, {
    method: "DELETE",
  }),

getFollowers: (userId: string, page = 1, pageSize = 20) =>
  apiRequest<PaginatedResult<UserSummary>>(
    `/api/v1/users/${userId}/followers?page=${page}&pageSize=${pageSize}`,
    { authenticated: false }
  ),

getFollowing: (userId: string, page = 1, pageSize = 20) =>
  apiRequest<PaginatedResult<UserSummary>>(
    `/api/v1/users/${userId}/following?page=${page}&pageSize=${pageSize}`,
    { authenticated: false }
  ),
```

**Current Gap:** Backend has these; just need frontend wrappers

---

### 1.4 Complete Auth Service (Password Management)

**File:** `frontend/src/services/auth-service.ts`

**Add these methods:**
```typescript
changePassword: (payload: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
  apiRequest<void>("/api/v1/auth/change-password", {
    method: "POST",
    body: payload,
  }),

forgotPassword: (email: string) =>
  apiRequest<{ message: string }>("/api/v1/auth/forgot-password", {
    method: "POST",
    body: { email },
    authenticated: false,
  }),

resetPassword: (payload: { token: string; newPassword: string; confirmPassword: string }) =>
  apiRequest<AuthResponse>("/api/v1/auth/reset-password", {
    method: "POST",
    body: payload,
    authenticated: false,
  }),

verifyEmail: (token: string) =>
  apiRequest<{ message: string }>(`/api/v1/auth/verify-email?token=${encodeURIComponent(token)}`, {
    method: "GET",
    authenticated: false,
  }),
```

**Effort:** 15 minutes  
**Impact:** HIGH - Unlocks password recovery

---

## PRIORITY 2: Real-Time Notifications (Week 1-2)

### 2.1 Implement NotificationHub Server Methods

**File:** `backend/src/SocialNetwork.API/Hubs/NotificationHub.cs`

**Replace placeholder with:**
```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using SocialNetwork.Application.Notifications.Interfaces;

namespace SocialNetwork.API.Hubs;

[Authorize]
public class NotificationHub : Hub
{
    private readonly INotificationService _notificationService;

    public NotificationHub(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    public override async Task OnConnectedAsync()
    {
        var userId = GetCurrentUserId();
        if (userId.HasValue)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId.Value}");
        }
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = GetCurrentUserId();
        if (userId.HasValue)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{userId.Value}");
        }
        await base.OnDisconnectedAsync(exception);
    }

    public async Task MarkAsRead(Guid notificationId)
    {
        var userId = GetCurrentUserId();
        if (!userId.HasValue) return;
        
        await _notificationService.MarkAsReadAsync(notificationId, userId.Value, CancellationToken.None);
        await Clients.Caller.SendAsync("NotificationRead", notificationId);
    }

    // Called by application service when sending notifications
    public async Task SendNotification(Guid recipientId, object notification)
    {
        await Clients.Group($"user:{recipientId}")
            .SendAsync("ReceiveNotification", notification);
    }

    private Guid? GetCurrentUserId()
    {
        var claim = Context.User?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)
            ?? Context.User?.FindFirst("sub");
        return Guid.TryParse(claim?.Value, out var userId) ? userId : null;
    }
}
```

**Effort:** 30 minutes  
**Impact:** HIGH - Enables real-time push notifications

---

### 2.2 Create Frontend Notification Hook

**File:** `frontend/src/hooks/use-notification-hub.ts`

**New file:**
```typescript
"use client";

import { useEffect, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { appConfig } from "@/lib/config";
import { useAuthStore } from "@/store/auth-store";
import type { Notification } from "@/types/notification";

export const useNotificationHub = (onNotification?: (notification: Notification) => void) => {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [connected, setConnected] = useState(false);
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${appConfig.signalrUrl}/hubs/notifications`, {
        accessTokenFactory: () => accessToken,
      })
      .withAutomaticReconnect()
      .withKeepAliveInterval(30_000) // 30 seconds
      .build();

    connectionRef.current = connection;

    // Listen for incoming notifications
    connection.on("ReceiveNotification", (notification: Notification) => {
      onNotification?.(notification);
    });

    connection.on("NotificationRead", (notificationId: string) => {
      // Handle read status update
    });

    connection
      .start()
      .then(() => setConnected(true))
      .catch(() => setConnected(false));

    return () => {
      setConnected(false);
      void connection.stop();
    };
  }, [accessToken, onNotification]);

  return {
    connected,
    connection: connectionRef.current,
  };
};
```

**Usage in component:**
```typescript
const { connected } = useNotificationHub((notification) => {
  // Handle new notification
  console.log("New notification:", notification);
  // Update UI, play sound, etc.
});
```

**Effort:** 20 minutes  
**Impact:** HIGH - Real-time notification delivery

---

## PRIORITY 3: User Interface Components (Week 2)

### 3.1 Create Followers Page

**File:** `frontend/src/app/(app)/users/[username]/followers/page.tsx`

**Template:**
```typescript
"use client";

import { useEffect, useState } from "react";
import { usersService } from "@/services/users-service";
import type { UserSummary } from "@/types/user";

export default function FollowersPage({ params }: { params: { username: string } }) {
  const [followers, setFollowers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const loadFollowers = async () => {
      setLoading(true);
      try {
        // First get user profile to get userId
        const profile = await usersService.getProfileByUsername(params.username);
        const result = await usersService.getFollowers(profile.id, page);
        setFollowers(result.items);
      } catch (error) {
        console.error("Failed to load followers:", error);
      } finally {
        setLoading(false);
      }
    };

    loadFollowers();
  }, [params.username, page]);

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold mb-6">Followers of @{params.username}</h1>
      
      {loading && <div>Loading...</div>}
      {followers.length === 0 && !loading && <div>No followers yet</div>}
      
      <div className="space-y-2">
        {followers.map((follower) => (
          <div key={follower.id} className="flex items-center justify-between p-3 border rounded">
            <div>
              <p className="font-semibold">@{follower.username}</p>
              <p className="text-sm text-gray-500">{follower.displayName}</p>
            </div>
            <button className="px-4 py-2 bg-blue-500 text-white rounded">
              {follower.isFollowing ? "Unfollow" : "Follow"}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 flex gap-2 justify-center">
        <button onClick={() => setPage(Math.max(1, page - 1))}>Previous</button>
        <span>Page {page}</span>
        <button onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}
```

**Effort:** 45 minutes  
**Impact:** MEDIUM - Improves user discovery

---

### 3.2 Create Post Edit & Delete UI

**File:** `frontend/src/components/posts/post-actions.tsx`

**Template:**
```typescript
"use client";

import { useState } from "react";
import { postsService } from "@/services/posts-service";
import type { Post } from "@/types/post";

interface PostActionsProps {
  post: Post;
  onUpdated?: (post: Post) => void;
  onDeleted?: () => void;
}

export function PostActions({ post, onUpdated, onDeleted }: PostActionsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEdit = async () => {
    try {
      await postsService.editPost(post.id, {
        content: editContent,
        visibility: post.visibility,
      });
      setIsEditing(false);
      onUpdated?.(post);
    } catch (error) {
      console.error("Failed to edit post:", error);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this post?")) return;
    
    try {
      await postsService.deletePost(post.id);
      onDeleted?.();
    } catch (error) {
      console.error("Failed to delete post:", error);
    }
  };

  if (!post.isOwnPost) return null;

  return (
    <div className="flex gap-2">
      <button
        onClick={() => setIsEditing(!isEditing)}
        className="px-3 py-1 text-sm bg-gray-200 rounded hover:bg-gray-300"
      >
        {isEditing ? "Cancel" : "Edit"}
      </button>

      {isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Edit Post</h2>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-2 border rounded mb-4"
              rows={4}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setIsEditing(false)} className="px-4 py-2 bg-gray-300 rounded">
                Cancel
              </button>
              <button onClick={handleEdit} className="px-4 py-2 bg-blue-500 text-white rounded">
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={handleDelete}
        className="px-3 py-1 text-sm bg-red-200 text-red-800 rounded hover:bg-red-300"
      >
        Delete
      </button>
    </div>
  );
}
```

**Effort:** 60 minutes  
**Impact:** HIGH - Improves user content management

---

### 3.3 Create User Blocking UI

**File:** `frontend/src/components/profile/block-user-button.tsx`

**Template:**
```typescript
"use client";

import { useState } from "react";
import { usersService } from "@/services/users-service";

interface BlockUserButtonProps {
  userId: string;
  isBlocked?: boolean;
}

export function BlockUserButton({ userId, isBlocked = false }: BlockUserButtonProps) {
  const [blocked, setBlocked] = useState(isBlocked);
  const [loading, setLoading] = useState(false);

  const handleBlock = async () => {
    setLoading(true);
    try {
      if (blocked) {
        await usersService.unblockUser(userId);
        setBlocked(false);
      } else {
        await usersService.blockUser(userId);
        setBlocked(true);
      }
    } catch (error) {
      console.error("Failed to toggle block:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleBlock}
      disabled={loading}
      className={`px-4 py-2 rounded font-semibold ${
        blocked
          ? "bg-red-100 text-red-700 hover:bg-red-200"
          : "bg-gray-200 text-gray-800 hover:bg-gray-300"
      }`}
    >
      {blocked ? "Unblock User" : "Block User"}
    </button>
  );
}
```

**Effort:** 30 minutes  
**Impact:** MEDIUM - Security and privacy feature

---

## PRIORITY 4: Backend Improvements (Week 2)

### 4.1 Enhance ChatHub with Message Broadcasting

**File:** `backend/src/SocialNetwork.API/Hubs/ChatHub.cs`

**Update to:**
```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using SocialNetwork.Application.Messaging.Interfaces;
using SocialNetwork.Application.Messaging.DTOs;

namespace SocialNetwork.API.Hubs;

[Authorize]
public class ChatHub : Hub
{
    private readonly IMessagingService _messagingService;

    public ChatHub(IMessagingService messagingService)
    {
        _messagingService = messagingService;
    }

    public override async Task OnConnectedAsync()
    {
        var userId = GetCurrentUserId();
        if (userId.HasValue)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId.Value}");
            // Optionally notify others that user is typing
            await Clients.All.SendAsync("UserStatusChanged", userId.Value, "online");
        }
        await base.OnConnectedAsync();
    }

    public async Task SendMessageToConversation(Guid conversationId, string content)
    {
        var userId = GetCurrentUserId();
        if (!userId.HasValue) return;

        try
        {
            // Create message via service
            var request = new SendMessageRequest(conversationId, content);
            var result = await _messagingService.SendMessageAsync(userId.Value, request, CancellationToken.None);
            
            if (result.Succeeded)
            {
                // Broadcast to all participants
                await Clients.Group($"conversation:{conversationId}")
                    .SendAsync("NewMessage", result.Value);
            }
        }
        catch (Exception ex)
        {
            await Clients.Caller.SendAsync("Error", ex.Message);
        }
    }

    public async Task JoinConversation(Guid conversationId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"conversation:{conversationId}");
    }

    public async Task LeaveConversation(Guid conversationId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"conversation:{conversationId}");
    }

    public async Task NotifyTyping(Guid conversationId, string username)
    {
        await Clients.Group($"conversation:{conversationId}")
            .SendAsync("UserTyping", username);
    }

    private Guid? GetCurrentUserId()
    {
        var claim = Context.User?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)
            ?? Context.User?.FindFirst("sub");
        return Guid.TryParse(claim?.Value, out var userId) ? userId : null;
    }
}
```

**Effort:** 45 minutes  
**Impact:** HIGH - Enables real-time chat features

---

### 4.2 Configure Email Service

**File:** `backend/appsettings.json`

**Add SMTP Configuration:**
```json
{
  "Smtp": {
    "Host": "smtp.gmail.com",
    "Port": 587,
    "Username": "your-email@gmail.com",
    "Password": "your-app-password",
    "From": "noreply@socialnetwork.com",
    "FromDisplayName": "SocialNetwork"
  }
}
```

**Or for SendGrid:**
```json
{
  "SendGrid": {
    "ApiKey": "SG.xxx",
    "FromEmail": "noreply@socialnetwork.com",
    "FromName": "SocialNetwork"
  }
}
```

**Effort:** 15 minutes  
**Impact:** HIGH - Enables password reset and email verification

---

## PRIORITY 5: Frontend Type Fixes (Week 1-2)

### 5.1 Handle C# JSON $values Array Issue

**File:** `frontend/src/services/api-client.ts`

**Update response parsing:**
```typescript
export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  // ... existing code ...

  if (!response.ok) {
    if (response.status === 401) {
      useAuthStore.getState().clearSession();
    }
    throw new Error(await parseError(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data = (await response.json()) as any;

  // Handle C# JSON serializer's $values array wrapper
  if (data && data.$values && Array.isArray(data.$values) && Object.keys(data).length === 1) {
    return data.$values as T;
  }

  return data as T;
}
```

**Impact:** Fixes pagination response parsing

---

## TESTING CHECKLIST

### Endpoint Tests (Before Deploying)

```
✓ POST /api/v1/auth/change-password
✓ POST /api/v1/auth/forgot-password  
✓ POST /api/v1/auth/reset-password
✓ GET /api/v1/auth/verify-email
✓ POST /api/v1/users/{userId}/block
✓ DELETE /api/v1/users/{userId}/block
✓ GET /api/v1/users/{userId}/followers
✓ GET /api/v1/users/{userId}/following
✓ PUT /api/v1/posts/{postId}
✓ DELETE /api/v1/posts/{postId}
✓ PUT /api/v1/comments/{commentId}
✓ DELETE /api/v1/comments/{commentId}
✓ POST /api/v1/comments/{commentId}/like
✓ DELETE /api/v1/comments/{commentId}/like
✓ GET /api/v1/comments/{commentId}/replies
```

---

## TIMELINE ESTIMATE

| Task | Priority | Effort | Timeline |
|------|----------|--------|----------|
| Add service methods | P1 | 2 hrs | Day 1 |
| Implement NotificationHub | P1 | 1.5 hrs | Day 1-2 |
| Create UI components | P2 | 4 hrs | Day 2-3 |
| Email configuration | P3 | 30 min | Day 3 |
| ChatHub enhancement | P4 | 1 hr | Day 3-4 |
| Testing & QA | - | 3 hrs | Day 4-5 |
| **Total** | - | **12 hrs** | **~1.5 weeks** |

---

## DEPLOYMENT CHECKLIST

- [ ] All service methods added
- [ ] NotificationHub implemented
- [ ] Email service configured  
- [ ] UI components created and tested
- [ ] API endpoints tested
- [ ] SignalR connections verified
- [ ] Performance tested
- [ ] Security review completed
- [ ] Documentation updated
- [ ] Hotfix rollback plan ready

---

**Next Steps:** Start with Priority 1 items for maximum impact
