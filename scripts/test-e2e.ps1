$BASE = "http://localhost:5000/api/v1"
$pass = 0
$fail = 0
$errors = @()

function Ok   ($label) { Write-Host "  [PASS] $label" -ForegroundColor Green;  $script:pass++ }
function Fail ($label, $detail) {
    Write-Host "  [FAIL] $label - $detail" -ForegroundColor Red
    $script:fail++
    $script:errors += "FAIL: $label - $detail"
}

function Req {
    param([string]$Method,[string]$Url,$Body=$null,[string]$Token=$null,[int[]]$Expect=@(200))
    $headers = @{ "Content-Type" = "application/json" }
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }
    try {
        $params = @{ Method=$Method; Uri=$Url; Headers=$headers; UseBasicParsing=$true }
        if ($Body) { $params["Body"] = ($Body | ConvertTo-Json -Depth 10) }
        $resp = Invoke-WebRequest @params -ErrorAction Stop
        $data = $null
        try { $data = $resp.Content | ConvertFrom-Json -ErrorAction SilentlyContinue } catch {}
        return @{ Code = [int]$resp.StatusCode; Data = $data }
    } catch {
        $code = 0
        if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
        $raw = $null
        try {
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($stream)
            $raw = $reader.ReadToEnd() | ConvertFrom-Json -ErrorAction SilentlyContinue
        } catch {}
        return @{ Code = $code; Data = $raw; Err = $_.Exception.Message }
    }
}

function Check {
    param([string]$Label,$Result,[int[]]$Expect=@(200,201))
    if ($Result.Code -in $Expect) { Ok $Label; return $true }
    $d = "HTTP $($Result.Code)"
    if ($Result.Data) { try { $d += " | " + ($Result.Data | ConvertTo-Json -Compress -Depth 3) } catch {} }
    elseif ($Result.Err)  { $d += " | $($Result.Err)" }
    Fail $Label $d
    return $false
}

function PostForm {
    param([string]$Url,[hashtable]$Fields,[string]$Token)
    $boundary = [System.Guid]::NewGuid().ToString()
    $body = ""
    foreach ($k in $Fields.Keys) {
        $body += "--$boundary`r`nContent-Disposition: form-data; name=`"$k`"`r`n`r`n$($Fields[$k])`r`n"
    }
    $body += "--$boundary--`r`n"
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
    $headers = @{ "Content-Type"="multipart/form-data; boundary=$boundary"; "Authorization"="Bearer $Token" }
    try {
        $r = Invoke-WebRequest -Uri $Url -Method POST -Headers $headers -Body $bytes -UseBasicParsing -ErrorAction Stop
        $data = $null; try { $data = $r.Content | ConvertFrom-Json -ErrorAction SilentlyContinue } catch {}
        return @{ Code=[int]$r.StatusCode; Data=$data }
    } catch {
        $c=0; if ($_.Exception.Response){$c=[int]$_.Exception.Response.StatusCode}
        $raw=$null
        try {
            $st=$_.Exception.Response.GetResponseStream()
            $rd=New-Object System.IO.StreamReader($st)
            $raw=$rd.ReadToEnd() | ConvertFrom-Json -ErrorAction SilentlyContinue
        } catch {}
        return @{ Code=$c; Data=$raw; Err=$_.Exception.Message }
    }
}

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host " Social Network - Full E2E API Test" -ForegroundColor Cyan
Write-Host "============================================`n" -ForegroundColor Cyan

$ts = [long](Get-Date -UFormat %s)

# 0. Health
Write-Host "[ 0. Health check ]" -ForegroundColor Yellow
$h = Req GET "http://localhost:5000/swagger"
if ($h.Code -eq 200) { Ok "Swagger UI reachable" } else { Fail "Swagger UI reachable" "HTTP $($h.Code)" }

# 1. Register
Write-Host "`n[ 1. Register users ]" -ForegroundColor Yellow
$u1reg = Req POST "$BASE/auth/register" @{ username="alice$ts"; email="alice$ts@test.com"; password="Alice@1234"; confirmPassword="Alice@1234" }
Check "Register alice" $u1reg
$u1token = $u1reg.Data.accessToken; $u1refresh = $u1reg.Data.refreshToken; $u1id = $u1reg.Data.user.id

$u2reg = Req POST "$BASE/auth/register" @{ username="bob$ts"; email="bob$ts@test.com"; password="Bob@1234"; confirmPassword="Bob@1234" }
Check "Register bob" $u2reg
$u2token = $u2reg.Data.accessToken; $u2id = $u2reg.Data.user.id

$u3reg = Req POST "$BASE/auth/register" @{ username="charlie$ts"; email="charlie$ts@test.com"; password="Charlie@1234"; confirmPassword="Charlie@1234" }
Check "Register charlie" $u3reg
$u3id = $u3reg.Data.user.id

if (-not $u1token) { Write-Host "`nFATAL: Registration failed." -ForegroundColor Red; exit 1 }

# 2. Auth
Write-Host "`n[ 2. Auth ]" -ForegroundColor Yellow
$login = Req POST "$BASE/auth/login" @{ email="alice$ts@test.com"; password="Alice@1234" }
Check "Login alice" $login
$u1token = $login.Data.accessToken

$badLogin = Req POST "$BASE/auth/login" @{ email="alice$ts@test.com"; password="wrongpass" }
Check "Wrong password returns 400" $badLogin @(400,401)

$refresh = Req POST "$BASE/auth/refresh" @{ refreshToken=$u1refresh }
Check "Refresh token" $refresh
if ($refresh.Data.accessToken) { $u1token = $refresh.Data.accessToken }

# 3. User profiles
Write-Host "`n[ 3. User profiles ]" -ForegroundColor Yellow
$profile = Req GET "$BASE/users/alice$ts"
Check "Get alice profile by username" $profile

$upd = Req PUT "$BASE/users/me/profile" @{ displayName="Alice Test"; bio="E2E test bio"; location="Bucharest"; website="https://example.com"; isPrivate=$false } -Token $u1token
Check "Update alice profile" $upd

# 4. Social graph
Write-Host "`n[ 4. Social graph ]" -ForegroundColor Yellow
$fol = Req POST "$BASE/users/$u2id/follow" -Token $u1token
Check "Alice follows Bob" $fol

Check "Get Bob followers"   (Req GET "$BASE/users/$u2id/followers")
Check "Get Alice following" (Req GET "$BASE/users/$u1id/following")

$unfol = Req DELETE "$BASE/users/$u2id/follow" -Token $u1token
Check "Alice unfollows Bob" $unfol

Req POST "$BASE/users/$u2id/follow" -Token $u1token | Out-Null

$blk = Req POST "$BASE/users/$u3id/block" -Token $u1token
Check "Alice blocks Charlie" $blk

$ublk = Req DELETE "$BASE/users/$u3id/block" -Token $u1token
Check "Alice unblocks Charlie" $ublk

# 5. Posts
Write-Host "`n[ 5. Posts ]" -ForegroundColor Yellow
$p1 = PostForm "$BASE/posts" @{ content="Hello from Alice e2etest"; visibility="Public" } $u1token
Check "Alice creates post 1" $p1
$p1id = $p1.Data.id

$p2 = PostForm "$BASE/posts" @{ content="Bob second post"; visibility="Public" } $u2token
Check "Bob creates post 2" $p2
$p2id = $p2.Data.id

$p3 = PostForm "$BASE/posts" @{ content="Alice second post"; visibility="Public" } $u1token
Check "Alice creates post 3" $p3
$p3id = $p3.Data.id

Check "Get post by ID"     (Req GET "$BASE/posts/$p1id")
Check "Get user posts"     (Req GET "$BASE/posts/user/$u1id")
Check "Get feed"           (Req GET "$BASE/posts/feed" -Token $u1token)
Check "Edit post"          (Req PUT "$BASE/posts/$p1id" @{ content="Alice post edited"; visibility="Public" } -Token $u1token)
Check "Like post"          (Req POST "$BASE/posts/$p2id/like" -Token $u1token)
Check "Unlike post"        (Req DELETE "$BASE/posts/$p2id/like" -Token $u1token)
Check "Save post"          (Req POST "$BASE/posts/$p2id/save" -Token $u1token)
Check "Get saved posts"    (Req GET "$BASE/posts/saved" -Token $u1token)
Check "Unsave post"        (Req DELETE "$BASE/posts/$p2id/save" -Token $u1token)

# 6. Comments
Write-Host "`n[ 6. Comments ]" -ForegroundColor Yellow
$com = Req POST "$BASE/posts/$p1id/comments" @{ content="Great post!" } -Token $u2token
Check "Bob comments" $com
$comId = $com.Data.id

$rep = Req POST "$BASE/posts/$p1id/comments" @{ content="Thanks!"; parentCommentId=$comId } -Token $u1token
Check "Alice replies" $rep
$repId = $rep.Data.id

Check "Get comments"       (Req GET "$BASE/posts/$p1id/comments")
Check "Get replies"        (Req GET "$BASE/comments/$comId/replies")
Check "Edit comment"       (Req PUT "$BASE/comments/$comId" @{ content="Edited comment" } -Token $u2token)
Check "Like comment"       (Req POST "$BASE/comments/$comId/like" -Token $u1token)
Check "Unlike comment"     (Req DELETE "$BASE/comments/$comId/like" -Token $u1token)
Check "Delete reply"       (Req DELETE "$BASE/comments/$repId" -Token $u1token) @(200,204)

# 7. Stories
Write-Host "`n[ 7. Stories ]" -ForegroundColor Yellow
$story = PostForm "$BASE/stories" @{ textContent="E2E story!"; backgroundColor="#4f46e5" } $u1token
Check "Alice creates story" $story
$storyId = $story.Data.id

Check "Get stories feed"   (Req GET "$BASE/stories/feed" -Token $u1token)
Check "Get user stories"   (Req GET "$BASE/stories/user/$u1id")
if ($storyId) {
    Check "Bob views story" (Req POST "$BASE/stories/$storyId/view" -Token $u2token)
    Check "Delete story"    (Req DELETE "$BASE/stories/$storyId" -Token $u1token) @(200,204)
}

# 8. Messaging
Write-Host "`n[ 8. Messaging ]" -ForegroundColor Yellow
$conv = Req POST "$BASE/messages/conversations/direct" @{ otherUserId=$u2id } -Token $u1token
Check "Start conversation" $conv
$convId = $conv.Data.id

Check "Get conversations"  (Req GET "$BASE/messages/conversations" -Token $u1token)
Check "Get conversation"   (Req GET "$BASE/messages/conversations/$convId" -Token $u1token)

$msg1 = Req POST "$BASE/messages/conversations/$convId/messages" @{ content="Hey Bob!" } -Token $u1token
Check "Alice sends message" $msg1 @(200,201)
$msgId = $msg1.Data.id

$msg2 = Req POST "$BASE/messages/conversations/$convId/messages" @{ content="Hey Alice!" } -Token $u2token
Check "Bob replies" $msg2 @(200,201)

Check "Get messages"       (Req GET "$BASE/messages/conversations/$convId/messages" -Token $u1token)
Check "Mark read"          (Req POST "$BASE/messages/conversations/$convId/read" -Token $u2token)
if ($msgId) {
    Check "Delete message" (Req DELETE "$BASE/messages/messages/$msgId" -Token $u1token) @(200,204)
}

# 9. Notifications
Write-Host "`n[ 9. Notifications ]" -ForegroundColor Yellow
Check "Get notifications"  (Req GET "$BASE/notifications" -Token $u1token)
Check "Get unread count"   (Req GET "$BASE/notifications/unread-count" -Token $u1token)
Check "Mark all read"      (Req POST "$BASE/notifications/read-all" -Token $u1token)

# 10. Search
Write-Host "`n[ 10. Search ]" -ForegroundColor Yellow
Check "Search users"       (Req GET "$BASE/search/users?q=alice")
Check "Search posts"       (Req GET "$BASE/search/posts?q=e2etest")
Check "Combined search"    (Req GET "$BASE/search?q=alice")

# 11. Cleanup
Write-Host "`n[ 11. Cleanup ]" -ForegroundColor Yellow
if ($p3id) { Check "Delete post 3" (Req DELETE "$BASE/posts/$p3id" -Token $u1token) @(200,204) }
if ($p1id) { Check "Delete post 1" (Req DELETE "$BASE/posts/$p1id" -Token $u1token) @(200,204) }
if ($p2id) { Check "Delete post 2" (Req DELETE "$BASE/posts/$p2id" -Token $u2token) @(200,204) }
Check "Logout alice"       (Req POST "$BASE/auth/logout" @{ refreshToken=$u1refresh } -Token $u1token)

# Summary
Write-Host "`n============================================" -ForegroundColor Cyan
if ($fail -eq 0) {
    Write-Host " ALL $pass TESTS PASSED" -ForegroundColor Green
} else {
    Write-Host " $pass passed, $fail FAILED" -ForegroundColor Yellow
    $errors | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
}
Write-Host "============================================" -ForegroundColor Cyan
if ($fail -gt 0) { exit 1 } else { exit 0 }
