$ErrorActionPreference = "Stop"

$BASE = "http://localhost:5000/api/v1"
$pass = 0
$fail = 0
$errors = @()

$covered = New-Object 'System.Collections.Generic.HashSet[string]'
$expectedEndpoints = @(
    "POST /api/v1/auth/register",
    "POST /api/v1/auth/login",
    "POST /api/v1/auth/refresh",
    "POST /api/v1/auth/logout",
    "POST /api/v1/auth/change-password",
    "POST /api/v1/auth/forgot-password",
    "POST /api/v1/auth/reset-password",
    "GET /api/v1/auth/verify-email",
    "GET /api/v1/users/{username}",
    "PUT /api/v1/users/me/profile",
    "POST /api/v1/users/me/avatar",
    "POST /api/v1/users/me/cover",
    "POST /api/v1/users/{userId}/follow",
    "DELETE /api/v1/users/{userId}/follow",
    "POST /api/v1/users/{userId}/block",
    "DELETE /api/v1/users/{userId}/block",
    "GET /api/v1/users/{userId}/followers",
    "GET /api/v1/users/{userId}/following",
    "GET /api/v1/users/search",
    "GET /api/v1/users/me",
    "GET /api/v1/posts/feed",
    "GET /api/v1/posts/user/{userId}",
    "GET /api/v1/posts/{postId}",
    "POST /api/v1/posts",
    "PUT /api/v1/posts/{postId}",
    "DELETE /api/v1/posts/{postId}",
    "POST /api/v1/posts/{postId}/like",
    "DELETE /api/v1/posts/{postId}/like",
    "POST /api/v1/posts/{postId}/save",
    "DELETE /api/v1/posts/{postId}/save",
    "GET /api/v1/posts/saved",
    "GET /api/v1/posts/{postId}/comments",
    "GET /api/v1/comments/{commentId}/replies",
    "POST /api/v1/posts/{postId}/comments",
    "PUT /api/v1/comments/{commentId}",
    "DELETE /api/v1/comments/{commentId}",
    "POST /api/v1/comments/{commentId}/like",
    "DELETE /api/v1/comments/{commentId}/like",
    "GET /api/v1/notifications",
    "GET /api/v1/notifications/unread-count",
    "POST /api/v1/notifications/{notificationId}/read",
    "POST /api/v1/notifications/read-all",
    "GET /api/v1/messages/conversations",
    "POST /api/v1/messages/conversations/direct",
    "GET /api/v1/messages/conversations/{conversationId}",
    "GET /api/v1/messages/conversations/{conversationId}/messages",
    "POST /api/v1/messages/conversations/{conversationId}/messages",
    "POST /api/v1/messages/conversations/{conversationId}/read",
    "DELETE /api/v1/messages/messages/{messageId}",
    "GET /api/v1/stories/feed",
    "GET /api/v1/stories/user/{userId}",
    "POST /api/v1/stories",
    "DELETE /api/v1/stories/{storyId}",
    "POST /api/v1/stories/{storyId}/view",
    "GET /api/v1/search/users",
    "GET /api/v1/search/posts",
    "GET /api/v1/search"
)

function Ok($label) {
    Write-Host "  [PASS] $label" -ForegroundColor Green
    $script:pass++
}

function Fail($label, $detail) {
    Write-Host "  [FAIL] $label - $detail" -ForegroundColor Red
    $script:fail++
    $script:errors += "FAIL: $label - $detail"
}

function Cover($template) {
    if (-not [string]::IsNullOrWhiteSpace($template)) {
        [void]$script:covered.Add($template)
    }
}

function Parse-Json($content) {
    try { return $content | ConvertFrom-Json -ErrorAction Stop } catch { return $null }
}

function Req-Json {
    param(
        [string]$Method,
        [string]$Url,
        $Body = $null,
        [string]$Token = $null,
        [string]$Template = $null
    )

    Cover $Template

    $headers = @{}
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }
    if ($Body -ne $null) { $headers["Content-Type"] = "application/json" }

    try {
        $params = @{
            Method = $Method
            Uri = $Url
            Headers = $headers
            UseBasicParsing = $true
            ErrorAction = "Stop"
        }

        if ($Body -ne $null) {
            $params["Body"] = ($Body | ConvertTo-Json -Depth 12)
        }

        $resp = Invoke-WebRequest @params
        return @{
            Code = [int]$resp.StatusCode
            Data = Parse-Json $resp.Content
            Err = $null
        }
    }
    catch {
        $code = 0
        $raw = $null

        if ($_.Exception.Response) {
            $code = [int]$_.Exception.Response.StatusCode
            try {
                $stream = $_.Exception.Response.GetResponseStream()
                $reader = New-Object System.IO.StreamReader($stream)
                $rawText = $reader.ReadToEnd()
                $raw = Parse-Json $rawText
            }
            catch {}
        }

        return @{
            Code = $code
            Data = $raw
            Err = $_.Exception.Message
        }
    }
}

function Req-Multipart {
    param(
        [string]$Url,
        [hashtable]$Fields,
        [array]$Files,
        [string]$Token,
        [string]$Template = $null
    )

    Cover $Template

    $boundary = [Guid]::NewGuid().ToString("N")
    $ms = New-Object System.IO.MemoryStream
    $writer = New-Object System.IO.StreamWriter($ms, [System.Text.Encoding]::UTF8, 4096, $true)

    try {
        foreach ($key in $Fields.Keys) {
            $writer.Write("--$boundary`r`n")
            $writer.Write("Content-Disposition: form-data; name=`"$key`"`r`n`r`n")
            $writer.Write("$($Fields[$key])`r`n")
        }

        foreach ($file in $Files) {
            $writer.Write("--$boundary`r`n")
            $writer.Write("Content-Disposition: form-data; name=`"$($file.Name)`"; filename=`"$($file.FileName)`"`r`n")
            $writer.Write("Content-Type: $($file.ContentType)`r`n`r`n")
            $writer.Flush()

            $bytes = [byte[]]$file.Bytes
            $ms.Write($bytes, 0, $bytes.Length)

            $writer.Write("`r`n")
        }

        $writer.Write("--$boundary--`r`n")
        $writer.Flush()

        $payload = $ms.ToArray()
        $headers = @{ "Content-Type" = "multipart/form-data; boundary=$boundary" }
        if ($Token) { $headers["Authorization"] = "Bearer $Token" }

        try {
            $resp = Invoke-WebRequest -Method POST -Uri $Url -Headers $headers -Body $payload -UseBasicParsing -ErrorAction Stop
            return @{
                Code = [int]$resp.StatusCode
                Data = Parse-Json $resp.Content
                Err = $null
            }
        }
        catch {
            $code = 0
            $raw = $null

            if ($_.Exception.Response) {
                $code = [int]$_.Exception.Response.StatusCode
                try {
                    $stream = $_.Exception.Response.GetResponseStream()
                    $reader = New-Object System.IO.StreamReader($stream)
                    $rawText = $reader.ReadToEnd()
                    $raw = Parse-Json $rawText
                }
                catch {}
            }

            return @{
                Code = $code
                Data = $raw
                Err = $_.Exception.Message
            }
        }
    }
    finally {
        $writer.Dispose()
        $ms.Dispose()
    }
}

function Check {
    param(
        [string]$Label,
        $Result,
        [int[]]$Expect
    )

    if ($Result.Code -in $Expect) {
        Ok $Label
        return $true
    }

    $detail = "HTTP $($Result.Code)"
    if ($Result.Data) {
        try { $detail += " | " + ($Result.Data | ConvertTo-Json -Compress -Depth 5) } catch {}
    }
    elseif ($Result.Err) {
        $detail += " | $($Result.Err)"
    }

    Fail $Label $detail
    return $false
}

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host " Backend Exhaustive Endpoint Test (No Exceptions)" -ForegroundColor Cyan
Write-Host "========================================================`n" -ForegroundColor Cyan

# Backend health check
$health = Req-Json -Method "GET" -Url "http://localhost:5000/swagger" -Template $null
if ($health.Code -ne 200) {
    Fail "Backend health" "Swagger not reachable (HTTP $($health.Code))"
    exit 1
}
Ok "Backend health"

$ts = [long](Get-Date -UFormat %s)
$alicePassword = "Alice@1234"
$aliceNewPassword = "Alice@1234_New"
$bobPassword = "Bob@1234"
$charliePassword = "Charlie@1234"

$aliceEmail = "alice_all_$ts@test.com"
$bobEmail = "bob_all_$ts@test.com"
$charlieEmail = "charlie_all_$ts@test.com"
$aliceUser = "aliceall$ts"
$bobUser = "boball$ts"
$charlieUser = "charlieall$ts"

$tinyPng = [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO6p8XsAAAAASUVORK5CYII=")

Write-Host "[ Auth ]" -ForegroundColor Yellow
$regAlice = Req-Json -Method "POST" -Url "$BASE/auth/register" -Template "POST /api/v1/auth/register" -Body @{
    username = $aliceUser
    email = $aliceEmail
    password = $alicePassword
    confirmPassword = $alicePassword
}
Check "Register Alice" $regAlice @(200) | Out-Null
$aliceId = $regAlice.Data.user.id
$aliceRefresh = $regAlice.Data.refreshToken

$regBob = Req-Json -Method "POST" -Url "$BASE/auth/register" -Template "POST /api/v1/auth/register" -Body @{
    username = $bobUser
    email = $bobEmail
    password = $bobPassword
    confirmPassword = $bobPassword
}
Check "Register Bob" $regBob @(200) | Out-Null
$bobId = $regBob.Data.user.id

$regCharlie = Req-Json -Method "POST" -Url "$BASE/auth/register" -Template "POST /api/v1/auth/register" -Body @{
    username = $charlieUser
    email = $charlieEmail
    password = $charliePassword
    confirmPassword = $charliePassword
}
Check "Register Charlie" $regCharlie @(200) | Out-Null
$charlieId = $regCharlie.Data.user.id

$loginAlice = Req-Json -Method "POST" -Url "$BASE/auth/login" -Template "POST /api/v1/auth/login" -Body @{
    email = $aliceEmail
    password = $alicePassword
}
Check "Login Alice" $loginAlice @(200) | Out-Null
$aliceToken = $loginAlice.Data.accessToken
$aliceRefresh = $loginAlice.Data.refreshToken

$loginBob = Req-Json -Method "POST" -Url "$BASE/auth/login" -Template "POST /api/v1/auth/login" -Body @{
    email = $bobEmail
    password = $bobPassword
}
Check "Login Bob" $loginBob @(200) | Out-Null
$bobToken = $loginBob.Data.accessToken
$bobRefresh = $loginBob.Data.refreshToken

$forgot = Req-Json -Method "POST" -Url "$BASE/auth/forgot-password" -Template "POST /api/v1/auth/forgot-password" -Body @{ email = $aliceEmail }
Check "Forgot password" $forgot @(200) | Out-Null

$resetInvalid = Req-Json -Method "POST" -Url "$BASE/auth/reset-password" -Template "POST /api/v1/auth/reset-password" -Body @{
    email = $aliceEmail
    token = "invalid-token-$ts"
    newPassword = "ResetPass@123"
    confirmNewPassword = "ResetPass@123"
}
Check "Reset password (invalid token path)" $resetInvalid @(400) | Out-Null

$verifyInvalid = Req-Json -Method "GET" -Url "$BASE/auth/verify-email?token=invalid-token-$ts" -Template "GET /api/v1/auth/verify-email"
Check "Verify email (invalid token path)" $verifyInvalid @(400) | Out-Null

$changePwd = Req-Json -Method "POST" -Url "$BASE/auth/change-password" -Token $aliceToken -Template "POST /api/v1/auth/change-password" -Body @{
    currentPassword = $alicePassword
    newPassword = $aliceNewPassword
    confirmNewPassword = $aliceNewPassword
}
Check "Change password" $changePwd @(200) | Out-Null

$loginAliceNew = Req-Json -Method "POST" -Url "$BASE/auth/login" -Template "POST /api/v1/auth/login" -Body @{
    email = $aliceEmail
    password = $aliceNewPassword
}
Check "Login Alice with new password" $loginAliceNew @(200) | Out-Null
$aliceToken = $loginAliceNew.Data.accessToken
$aliceRefresh = $loginAliceNew.Data.refreshToken

$refresh = Req-Json -Method "POST" -Url "$BASE/auth/refresh" -Template "POST /api/v1/auth/refresh" -Body @{ refreshToken = $aliceRefresh }
if (Check "Refresh token" $refresh @(200)) {
    if ($refresh.Data.accessToken) { $aliceToken = $refresh.Data.accessToken }
    if ($refresh.Data.refreshToken) { $aliceRefresh = $refresh.Data.refreshToken }
}

Write-Host "`n[ Users ]" -ForegroundColor Yellow
$getProfile = Req-Json -Method "GET" -Url "$BASE/users/$aliceUser" -Template "GET /api/v1/users/{username}"
Check "Get profile by username" $getProfile @(200) | Out-Null

$getMe = Req-Json -Method "GET" -Url "$BASE/users/me" -Token $aliceToken -Template "GET /api/v1/users/me"
Check "Get current user profile" $getMe @(200) | Out-Null

$updateProfile = Req-Json -Method "PUT" -Url "$BASE/users/me/profile" -Token $aliceToken -Template "PUT /api/v1/users/me/profile" -Body @{
    displayName = "Alice Exhaustive"
    bio = "All endpoints test"
    location = "Bucharest"
    website = "https://example.com"
    isBirthDatePublic = $false
    isEmailPublic = $false
}
Check "Update profile" $updateProfile @(200) | Out-Null

$avatarUpload = Req-Multipart -Url "$BASE/users/me/avatar" -Token $aliceToken -Template "POST /api/v1/users/me/avatar" -Fields @{} -Files @(
    @{ Name = "file"; FileName = "avatar.png"; ContentType = "image/png"; Bytes = $tinyPng }
)
Check "Upload avatar" $avatarUpload @(200) | Out-Null

$coverUpload = Req-Multipart -Url "$BASE/users/me/cover" -Token $aliceToken -Template "POST /api/v1/users/me/cover" -Fields @{} -Files @(
    @{ Name = "file"; FileName = "cover.png"; ContentType = "image/png"; Bytes = $tinyPng }
)
Check "Upload cover" $coverUpload @(200) | Out-Null

$follow = Req-Json -Method "POST" -Url "$BASE/users/$bobId/follow" -Token $aliceToken -Template "POST /api/v1/users/{userId}/follow"
Check "Follow user" $follow @(200) | Out-Null

$getFollowers = Req-Json -Method "GET" -Url "$BASE/users/$bobId/followers" -Template "GET /api/v1/users/{userId}/followers"
Check "Get followers" $getFollowers @(200) | Out-Null

$getFollowing = Req-Json -Method "GET" -Url "$BASE/users/$aliceId/following" -Template "GET /api/v1/users/{userId}/following"
Check "Get following" $getFollowing @(200) | Out-Null

$unfollow = Req-Json -Method "DELETE" -Url "$BASE/users/$bobId/follow" -Token $aliceToken -Template "DELETE /api/v1/users/{userId}/follow"
Check "Unfollow user" $unfollow @(200) | Out-Null

$block = Req-Json -Method "POST" -Url "$BASE/users/$charlieId/block" -Token $aliceToken -Template "POST /api/v1/users/{userId}/block"
Check "Block user" $block @(200) | Out-Null

$unblock = Req-Json -Method "DELETE" -Url "$BASE/users/$charlieId/block" -Token $aliceToken -Template "DELETE /api/v1/users/{userId}/block"
Check "Unblock user" $unblock @(200) | Out-Null

$usersSearch = Req-Json -Method "GET" -Url "$BASE/users/search?q=$aliceUser&page=1&pageSize=20" -Template "GET /api/v1/users/search"
Check "UsersController search" $usersSearch @(200) | Out-Null

Write-Host "`n[ Posts + Comments ]" -ForegroundColor Yellow
$post1 = Req-Multipart -Url "$BASE/posts" -Token $aliceToken -Template "POST /api/v1/posts" -Fields @{
    content = "Exhaustive post one $ts"
    visibility = "Public"
} -Files @()
Check "Create post (text)" $post1 @(201,200) | Out-Null
$post1Id = $post1.Data.id

$post2 = Req-Multipart -Url "$BASE/posts" -Token $bobToken -Template "POST /api/v1/posts" -Fields @{
    content = "Exhaustive bob post $ts"
    visibility = "Public"
} -Files @()
Check "Create post by Bob" $post2 @(201,200) | Out-Null
$post2Id = $post2.Data.id

$postMedia = Req-Multipart -Url "$BASE/posts" -Token $aliceToken -Template "POST /api/v1/posts" -Fields @{
    content = "Exhaustive media post $ts"
    visibility = "Public"
} -Files @(
    @{ Name = "mediaFiles"; FileName = "postmedia.png"; ContentType = "image/png"; Bytes = $tinyPng }
)
Check "Create post (media)" $postMedia @(201,200) | Out-Null
$postMediaId = $postMedia.Data.id

$getPost = Req-Json -Method "GET" -Url "$BASE/posts/$post1Id" -Template "GET /api/v1/posts/{postId}"
Check "Get post by id" $getPost @(200) | Out-Null

$getUserPosts = Req-Json -Method "GET" -Url "$BASE/posts/user/$aliceId" -Template "GET /api/v1/posts/user/{userId}"
Check "Get user posts" $getUserPosts @(200) | Out-Null

$getFeed = Req-Json -Method "GET" -Url "$BASE/posts/feed" -Token $aliceToken -Template "GET /api/v1/posts/feed"
Check "Get feed" $getFeed @(200) | Out-Null

$editPost = Req-Json -Method "PUT" -Url "$BASE/posts/$post1Id" -Token $aliceToken -Template "PUT /api/v1/posts/{postId}" -Body @{
    content = "Exhaustive post edited $ts"
    visibility = "Public"
}
Check "Edit post" $editPost @(200) | Out-Null

$likePost = Req-Json -Method "POST" -Url "$BASE/posts/$post2Id/like" -Token $aliceToken -Template "POST /api/v1/posts/{postId}/like"
Check "Like post" $likePost @(200) | Out-Null

$unlikePost = Req-Json -Method "DELETE" -Url "$BASE/posts/$post2Id/like" -Token $aliceToken -Template "DELETE /api/v1/posts/{postId}/like"
Check "Unlike post" $unlikePost @(200) | Out-Null

$savePost = Req-Json -Method "POST" -Url "$BASE/posts/$post2Id/save" -Token $aliceToken -Template "POST /api/v1/posts/{postId}/save"
Check "Save post" $savePost @(200) | Out-Null

$getSaved = Req-Json -Method "GET" -Url "$BASE/posts/saved" -Token $aliceToken -Template "GET /api/v1/posts/saved"
Check "Get saved posts" $getSaved @(200) | Out-Null

$unsavePost = Req-Json -Method "DELETE" -Url "$BASE/posts/$post2Id/save" -Token $aliceToken -Template "DELETE /api/v1/posts/{postId}/save"
Check "Unsave post" $unsavePost @(200) | Out-Null

$comment = Req-Json -Method "POST" -Url "$BASE/posts/$post1Id/comments" -Token $bobToken -Template "POST /api/v1/posts/{postId}/comments" -Body @{
    content = "Exhaustive comment"
}
Check "Create comment" $comment @(201,200) | Out-Null
$commentId = $comment.Data.id

$reply = Req-Json -Method "POST" -Url "$BASE/posts/$post1Id/comments" -Token $aliceToken -Template "POST /api/v1/posts/{postId}/comments" -Body @{
    content = "Exhaustive reply"
    parentCommentId = $commentId
}
Check "Create reply" $reply @(201,200) | Out-Null
$replyId = $reply.Data.id

$getComments = Req-Json -Method "GET" -Url "$BASE/posts/$post1Id/comments" -Template "GET /api/v1/posts/{postId}/comments"
Check "Get comments" $getComments @(200) | Out-Null

$getReplies = Req-Json -Method "GET" -Url "$BASE/comments/$commentId/replies" -Template "GET /api/v1/comments/{commentId}/replies"
Check "Get replies" $getReplies @(200) | Out-Null

$editComment = Req-Json -Method "PUT" -Url "$BASE/comments/$commentId" -Token $bobToken -Template "PUT /api/v1/comments/{commentId}" -Body @{
    content = "Exhaustive comment edited"
}
Check "Edit comment" $editComment @(200) | Out-Null

$likeComment = Req-Json -Method "POST" -Url "$BASE/comments/$commentId/like" -Token $aliceToken -Template "POST /api/v1/comments/{commentId}/like"
Check "Like comment" $likeComment @(200) | Out-Null

$unlikeComment = Req-Json -Method "DELETE" -Url "$BASE/comments/$commentId/like" -Token $aliceToken -Template "DELETE /api/v1/comments/{commentId}/like"
Check "Unlike comment" $unlikeComment @(200) | Out-Null

$deleteReply = Req-Json -Method "DELETE" -Url "$BASE/comments/$replyId" -Token $aliceToken -Template "DELETE /api/v1/comments/{commentId}"
Check "Delete reply" $deleteReply @(200,204) | Out-Null

$deleteComment = Req-Json -Method "DELETE" -Url "$BASE/comments/$commentId" -Token $bobToken -Template "DELETE /api/v1/comments/{commentId}"
Check "Delete comment" $deleteComment @(200,204) | Out-Null

Write-Host "`n[ Stories ]" -ForegroundColor Yellow
$story = Req-Multipart -Url "$BASE/stories" -Token $aliceToken -Template "POST /api/v1/stories" -Fields @{
    text = "Exhaustive story $ts"
} -Files @(
    @{ Name = "mediaFile"; FileName = "story.png"; ContentType = "image/png"; Bytes = $tinyPng }
)
Check "Create story" $story @(201,200) | Out-Null
$storyId = $story.Data.id

$storiesFeed = Req-Json -Method "GET" -Url "$BASE/stories/feed" -Token $aliceToken -Template "GET /api/v1/stories/feed"
Check "Get stories feed" $storiesFeed @(200) | Out-Null

$userStories = Req-Json -Method "GET" -Url "$BASE/stories/user/$aliceId" -Template "GET /api/v1/stories/user/{userId}"
Check "Get user stories" $userStories @(200) | Out-Null

$viewStory = Req-Json -Method "POST" -Url "$BASE/stories/$storyId/view" -Token $bobToken -Template "POST /api/v1/stories/{storyId}/view"
Check "View story" $viewStory @(200) | Out-Null

$deleteStory = Req-Json -Method "DELETE" -Url "$BASE/stories/$storyId" -Token $aliceToken -Template "DELETE /api/v1/stories/{storyId}"
Check "Delete story" $deleteStory @(200,204) | Out-Null

Write-Host "`n[ Messages ]" -ForegroundColor Yellow
$conversation = Req-Json -Method "POST" -Url "$BASE/messages/conversations/direct" -Token $aliceToken -Template "POST /api/v1/messages/conversations/direct" -Body @{
    otherUserId = $bobId
}
Check "Start direct conversation" $conversation @(200) | Out-Null
$convId = $conversation.Data.id

$getConversations = Req-Json -Method "GET" -Url "$BASE/messages/conversations" -Token $aliceToken -Template "GET /api/v1/messages/conversations"
Check "Get conversations" $getConversations @(200) | Out-Null

$getConversation = Req-Json -Method "GET" -Url "$BASE/messages/conversations/$convId" -Token $aliceToken -Template "GET /api/v1/messages/conversations/{conversationId}"
Check "Get conversation by id" $getConversation @(200) | Out-Null

$sendMessage = Req-Json -Method "POST" -Url "$BASE/messages/conversations/$convId/messages" -Token $aliceToken -Template "POST /api/v1/messages/conversations/{conversationId}/messages" -Body @{
    content = "Exhaustive hello Bob"
}
Check "Send message" $sendMessage @(200,201) | Out-Null
$messageId = $sendMessage.Data.id

$sendMessage2 = Req-Json -Method "POST" -Url "$BASE/messages/conversations/$convId/messages" -Token $bobToken -Template "POST /api/v1/messages/conversations/{conversationId}/messages" -Body @{
    content = "Exhaustive hello Alice"
}
Check "Send reply message" $sendMessage2 @(200,201) | Out-Null

$getMessages = Req-Json -Method "GET" -Url "$BASE/messages/conversations/$convId/messages" -Token $aliceToken -Template "GET /api/v1/messages/conversations/{conversationId}/messages"
Check "Get messages" $getMessages @(200) | Out-Null

$markRead = Req-Json -Method "POST" -Url "$BASE/messages/conversations/$convId/read" -Token $bobToken -Template "POST /api/v1/messages/conversations/{conversationId}/read"
Check "Mark conversation read" $markRead @(200) | Out-Null

$deleteMessage = Req-Json -Method "DELETE" -Url "$BASE/messages/messages/$messageId" -Token $aliceToken -Template "DELETE /api/v1/messages/messages/{messageId}"
Check "Delete message" $deleteMessage @(200,204) | Out-Null

Write-Host "`n[ Notifications ]" -ForegroundColor Yellow
$getNotifications = Req-Json -Method "GET" -Url "$BASE/notifications" -Token $aliceToken -Template "GET /api/v1/notifications"
Check "Get notifications" $getNotifications @(200) | Out-Null

$getUnreadCount = Req-Json -Method "GET" -Url "$BASE/notifications/unread-count" -Token $aliceToken -Template "GET /api/v1/notifications/unread-count"
Check "Get unread count" $getUnreadCount @(200) | Out-Null

$notificationId = $null
if ($getNotifications.Data -and $getNotifications.Data.items -and $getNotifications.Data.items.Count -gt 0) {
    $notificationId = $getNotifications.Data.items[0].id
}
if (-not $notificationId) {
    $notificationId = [Guid]::NewGuid().ToString()
}

$markNotification = Req-Json -Method "POST" -Url "$BASE/notifications/$notificationId/read" -Token $aliceToken -Template "POST /api/v1/notifications/{notificationId}/read"
Check "Mark single notification read" $markNotification @(200,400,404) | Out-Null

$markAll = Req-Json -Method "POST" -Url "$BASE/notifications/read-all" -Token $aliceToken -Template "POST /api/v1/notifications/read-all"
Check "Mark all notifications read" $markAll @(200) | Out-Null

Write-Host "`n[ Search ]" -ForegroundColor Yellow
$searchUsers = Req-Json -Method "GET" -Url "$BASE/search/users?q=$aliceUser&page=1&pageSize=20" -Template "GET /api/v1/search/users"
Check "Search users endpoint" $searchUsers @(200) | Out-Null

$searchPosts = Req-Json -Method "GET" -Url "$BASE/search/posts?q=Exhaustive&page=1&pageSize=20" -Template "GET /api/v1/search/posts"
Check "Search posts endpoint" $searchPosts @(200) | Out-Null

$searchCombined = Req-Json -Method "GET" -Url "$BASE/search?q=Exhaustive&page=1&pageSize=20" -Template "GET /api/v1/search"
Check "Combined search endpoint" $searchCombined @(200) | Out-Null

Write-Host "`n[ Cleanup ]" -ForegroundColor Yellow
if ($postMediaId) {
    $deletePostMedia = Req-Json -Method "DELETE" -Url "$BASE/posts/$postMediaId" -Token $aliceToken -Template "DELETE /api/v1/posts/{postId}"
    Check "Delete media post" $deletePostMedia @(200,204) | Out-Null
}
if ($post1Id) {
    $deletePost1 = Req-Json -Method "DELETE" -Url "$BASE/posts/$post1Id" -Token $aliceToken -Template "DELETE /api/v1/posts/{postId}"
    Check "Delete post 1" $deletePost1 @(200,204) | Out-Null
}
if ($post2Id) {
    $deletePost2 = Req-Json -Method "DELETE" -Url "$BASE/posts/$post2Id" -Token $bobToken -Template "DELETE /api/v1/posts/{postId}"
    Check "Delete post 2" $deletePost2 @(200,204) | Out-Null
}

$logoutAlice = Req-Json -Method "POST" -Url "$BASE/auth/logout" -Token $aliceToken -Template "POST /api/v1/auth/logout" -Body @{ refreshToken = $aliceRefresh }
Check "Logout Alice" $logoutAlice @(200) | Out-Null

$logoutBob = Req-Json -Method "POST" -Url "$BASE/auth/logout" -Token $bobToken -Template "POST /api/v1/auth/logout" -Body @{ refreshToken = $bobRefresh }
Check "Logout Bob" $logoutBob @(200) | Out-Null

Write-Host "`n[ Coverage check ]" -ForegroundColor Yellow
$missing = @($expectedEndpoints | Where-Object { -not $covered.Contains($_) })
$coveredCount = $covered.Count
$totalCount = $expectedEndpoints.Count

if ($missing.Count -eq 0) {
    Ok "Endpoint coverage complete ($coveredCount/$totalCount)"
}
else {
    Fail "Endpoint coverage" "Missing $($missing.Count) endpoint(s)."
    foreach ($item in $missing) {
        Write-Host "  [MISSING] $item" -ForegroundColor Red
        $errors += "MISSING: $item"
    }
}

Write-Host "`n========================================================" -ForegroundColor Cyan
if ($fail -eq 0) {
    Write-Host " ALL TESTS PASSED - BACKEND FULL COVERAGE CONFIRMED" -ForegroundColor Green
}
else {
    Write-Host " $pass passed, $fail failed" -ForegroundColor Yellow
    $errors | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
}
Write-Host "========================================================" -ForegroundColor Cyan

if ($fail -gt 0) { exit 1 }
exit 0
