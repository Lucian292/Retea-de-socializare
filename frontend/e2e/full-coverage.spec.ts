import { test, expect, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";

const API_BASE = "http://localhost:5000/api/v1";
const MAIN_PASSWORD = "TestPassword123!";
const UPDATED_PASSWORD = "TestPassword123!_Updated";
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO6p8XsAAAAASUVORK5CYII=",
  "base64",
);

interface AuthPayload {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    username: string;
    email: string;
  };
}

interface SeedUser {
  id: string;
  username: string;
  email: string;
  password: string;
  accessToken: string;
  refreshToken: string;
}

interface SeedData {
  stamp: number;
  alice: SeedUser;
  bob: SeedUser;
  carol: SeedUser;
  bobPostId: string;
  bobPostContent: string;
  alicePostId: string;
  alicePostContent: string;
}

type MultipartValue =
  | string
  | number
  | boolean
  | {
      name: string;
      mimeType: string;
      buffer: Buffer;
    };

let seed: SeedData;

function authHeaders(token?: string): Record<string, string> | undefined {
  if (!token) return undefined;
  return { Authorization: `Bearer ${token}` };
}

async function parseJson<T>(response: APIResponse): Promise<T | undefined> {
  const raw = await response.text();
  if (!raw) return undefined;
  return JSON.parse(raw) as T;
}

async function waitMs(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiJson<T>(
  request: APIRequestContext,
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  options?: {
    token?: string;
    data?: unknown;
    expectedStatus?: number[];
  },
): Promise<T> {
  const expectedStatus = options?.expectedStatus ?? [200];
  const maxAttempts = 12;
  let response: APIResponse | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    response = await request.fetch(`${API_BASE}${path}`, {
      method,
      headers: authHeaders(options?.token),
      data: options?.data,
    });

    if (response.status() !== 429 || attempt === maxAttempts) {
      break;
    }

    // Back off aggressively on throttling to let backend rate limit windows reset.
    const retryAfter = response.headers()["retry-after"];
    const retryAfterSeconds = retryAfter ? Number.parseInt(retryAfter, 10) : Number.NaN;
    const waitTimeMs = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
      ? retryAfterSeconds * 1000
      : 10000;
    await waitMs(waitTimeMs);
  }

  expect(response).not.toBeNull();
  const safeResponse = response as APIResponse;

  expect(
    expectedStatus,
    `${method} ${path} expected one of [${expectedStatus.join(", ")}], got ${safeResponse.status()}`,
  ).toContain(safeResponse.status());

  if (safeResponse.status() === 204) {
    return undefined as T;
  }

  const parsed = await parseJson<T>(safeResponse);
  return parsed as T;
}
async function apiMultipart<T>(
  request: APIRequestContext,
  path: string,
  options: {
    token: string;
    multipart: Record<string, MultipartValue>;
    expectedStatus?: number[];
  },
): Promise<T> {
  const response = await request.fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: authHeaders(options.token),
    multipart: options.multipart,
  });

  const expectedStatus = options.expectedStatus ?? [200];
  expect(
    expectedStatus,
    `POST ${path} expected one of [${expectedStatus.join(", ")}], got ${response.status()}`,
  ).toContain(response.status());

  if (response.status() === 204) {
    return undefined as T;
  }

  const parsed = await parseJson<T>(response);
  return parsed as T;
}

async function registerUser(
  request: APIRequestContext,
  base: string,
  stamp: number,
  suffix: string,
  password: string,
): Promise<SeedUser> {
  const username = `${base}${stamp}${suffix}`;
  const email = `${username}@test.com`;

  const payload = await apiJson<AuthPayload>(request, "POST", "/auth/register", {
    expectedStatus: [200],
    data: {
      username,
      email,
      password,
      confirmPassword: password,
    },
  });

  return {
    id: payload.user.id,
    username,
    email,
    password,
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
  };
}

async function createPost(request: APIRequestContext, token: string, content: string): Promise<{ id: string }> {
  return apiMultipart<{ id: string }>(request, "/posts", {
    token,
    expectedStatus: [200, 201],
    multipart: {
      content,
      visibility: "Public",
    },
  });
}

async function createStory(request: APIRequestContext, token: string, text: string): Promise<void> {
  await apiMultipart<{ id: string }>(request, "/stories", {
    token,
    expectedStatus: [200, 201],
    multipart: {
      text,
      mediaFile: {
        name: "story.png",
        mimeType: "image/png",
        buffer: TINY_PNG,
      },
    },
  });
}

async function loginWithUi(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/feed/);
}

async function seedBackendState(request: APIRequestContext): Promise<SeedData> {
  const stamp = Date.now();

  const alice = await registerUser(request, "allalice", stamp, "a", MAIN_PASSWORD);
  const bob = await registerUser(request, "allbob", stamp, "b", MAIN_PASSWORD);
  const carol = await registerUser(request, "allcarol", stamp, "c", MAIN_PASSWORD);

  const alicePostContent = `Seed owner post ${stamp}`;
  const bobPostContent = `Seed public bob post ${stamp}`;

  const alicePost = await createPost(request, alice.accessToken, alicePostContent);
  const bobPost = await createPost(request, bob.accessToken, bobPostContent);

  await apiJson<void>(request, "POST", `/users/${bob.id}/follow`, {
    token: alice.accessToken,
    expectedStatus: [200],
  });

  await apiJson<void>(request, "POST", `/users/${carol.id}/follow`, {
    token: bob.accessToken,
    expectedStatus: [200],
  });

  await apiJson<void>(request, "POST", `/users/${alice.id}/follow`, {
    token: bob.accessToken,
    expectedStatus: [200],
  });

  const followersSeedCount = 0;
  for (let i = 0; i < followersSeedCount; i += 1) {
    const follower = await registerUser(request, "allfollower", stamp, `${i}`, MAIN_PASSWORD);
    await apiJson<void>(request, "POST", `/users/${bob.id}/follow`, {
      token: follower.accessToken,
      expectedStatus: [200],
    });
  }

  const conversation = await apiJson<{ id: string }>(request, "POST", "/messages/conversations/direct", {
    token: alice.accessToken,
    expectedStatus: [200],
    data: {
      otherUserId: bob.id,
    },
  });

  await apiJson<void>(request, "POST", `/messages/conversations/${conversation.id}/messages`, {
    token: alice.accessToken,
    expectedStatus: [200, 201],
    data: {
      content: `Seed message from Alice ${stamp}`,
    },
  });

  await apiJson<void>(request, "POST", `/messages/conversations/${conversation.id}/messages`, {
    token: bob.accessToken,
    expectedStatus: [200, 201],
    data: {
      content: `Seed reply from Bob ${stamp}`,
    },
  });

  await createStory(request, bob.accessToken, `Seed story one ${stamp}`);
  await createStory(request, bob.accessToken, `Seed story two ${stamp}`);

  await apiJson<void>(request, "POST", `/posts/${alicePost.id}/like`, {
    token: bob.accessToken,
    expectedStatus: [200],
  });

  await apiJson<void>(request, "POST", `/users/${alice.id}/follow`, {
    token: carol.accessToken,
    expectedStatus: [200],
  });

  return {
    stamp,
    alice,
    bob,
    carol,
    bobPostId: bobPost.id,
    bobPostContent,
    alicePostId: alicePost.id,
    alicePostContent,
  };
}

test.describe("Frontend full coverage (all major buttons and flows)", () => {
  test.setTimeout(600000);

  test.beforeAll(async ({ request }) => {
    seed = await seedBackendState(request);
  });

  test("01. Public pages and auth buttons", async ({ page }) => {
    const uiUserStamp = `${Date.now()}`;
    const uiUsername = `allui${uiUserStamp}`;
    const uiEmail = `${uiUsername}@test.com`;

    await page.goto("/");
    await page.locator("header").getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByRole("link", { name: /create an account/i }).click();
    await expect(page).toHaveURL(/\/register/);

    await page.getByPlaceholder("Username").fill(uiUsername);
    await page.getByPlaceholder("Email").fill(uiEmail);
    const registerPasswords = page.locator('input[type="password"]');
    await registerPasswords.nth(0).fill(MAIN_PASSWORD);
    await registerPasswords.nth(1).fill(MAIN_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/feed/);

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/forgot-password");
    await page.getByPlaceholder("Enter your email").fill(seed.alice.email);
    await page.getByRole("button", { name: "Send Reset Link" }).click();
    await expect(page.getByText("Check your email", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: /try again/i }).click();
    await expect(page.getByRole("button", { name: "Send Reset Link" })).toBeVisible();
    await page.getByRole("link", { name: /log in/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/reset-password?token=invalid-token-from-e2e");
    await page.getByPlaceholder("Enter new password").fill("InvalidFlow123!");
    await page.getByPlaceholder("Confirm new password").fill("InvalidFlow123!");
    await page.getByRole("button", { name: "Reset Password" }).click();
    await expect(page).toHaveURL(/\/reset-password/);

    await page.getByRole("link", { name: /log in/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/reset-password");
    await page.getByRole("link", { name: /request a new link/i }).click();
    await expect(page).toHaveURL(/\/forgot-password/);

    await page.goto("/");
    await page.getByRole("link", { name: "Start free" }).click();
    await expect(page).toHaveURL(/\/register/);
  });

  test("02. App navigation, feed actions, and composer buttons", async ({ page }) => {
    await loginWithUi(page, seed.alice.email, MAIN_PASSWORD);

    await page.getByRole("link", { name: "Search" }).first().click();
    await expect(page).toHaveURL(/\/search/);

    await page.getByRole("link", { name: "Messages" }).first().click();
    await expect(page).toHaveURL(/\/messages/);

    await page.getByRole("link", { name: "Notifications" }).first().click();
    await expect(page).toHaveURL(/\/notifications/);

    await page.getByRole("link", { name: "Saved" }).first().click();
    await expect(page).toHaveURL(/\/saved/);

    await page.getByRole("link", { name: "Feed" }).first().click();
    await expect(page).toHaveURL(/\/feed/);

    const cardPostText = `UI card post ${seed.stamp}`;
    const createCard = page
      .locator("section")
      .filter({ has: page.getByPlaceholder("Share what you're building, learning, or feeling...") })
      .first();

    await createCard.getByPlaceholder("Share what you're building, learning, or feeling...").fill(cardPostText);
    await createCard.locator("select").selectOption("FriendsOnly");
    await createCard.locator('input[type="file"]').setInputFiles({
      name: "post-card.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });
    await createCard.getByRole("button", { name: /post/i }).click();
    await expect(page.getByText(cardPostText)).toBeVisible();

    const fullComposerLink = page.locator('a[href="/posts/create"]').first();
    await expect(fullComposerLink).toBeVisible();
    await fullComposerLink.click();
    await expect(page).toHaveURL(/\/posts\/create/);

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page).toHaveURL(/\/feed/);

    const fullComposerText = `UI full composer post ${seed.stamp}`;
    await page.goto("/posts/create");
    await page.getByPlaceholder("What's happening?").fill(fullComposerText);
    await page.locator('input[type="file"]').setInputFiles({
      name: "full-composer.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });

    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByRole("heading", { name: "Publish post?" })).toBeVisible();

    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("heading", { name: "Publish post?" })).toHaveCount(0);

    await page.getByRole("button", { name: "Publish" }).click();
    await page.getByRole("button", { name: "Back" }).click();

    await page.getByRole("button", { name: "Publish" }).click();
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page).toHaveURL(/\/feed/);
    await expect(page.getByText(fullComposerText)).toBeVisible();

    const bobCard = page.locator("article").filter({ hasText: seed.bobPostContent }).first();
    await expect(bobCard).toBeVisible();

    const likeButton = bobCard.locator("button").first();
    await likeButton.click();

    await bobCard.getByRole("button", { name: "Save" }).click();

    await page.getByRole("link", { name: "Saved" }).first().click();
    await expect(page).toHaveURL(/\/saved/);

    const savedCard = page.locator("article").filter({ hasText: seed.bobPostContent }).first();
    await expect(savedCard).toBeVisible();
    await savedCard.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("article").filter({ hasText: seed.bobPostContent })).toHaveCount(0);
  });

  test("03. Post options and comments/replies buttons", async ({ page }) => {
    await loginWithUi(page, seed.alice.email, MAIN_PASSWORD);
    await page.goto("/feed");

    const ownerCard = page.locator("article").filter({ hasText: seed.alicePostContent }).first();
    await expect(ownerCard).toBeVisible();

    await ownerCard.getByRole("button", { name: "Post options" }).click();
    await ownerCard.getByRole("button", { name: "Edit" }).click();

    const editPostHeading = page.getByRole("heading", { name: "Edit Post" });
    let isEditPostModalVisible = false;
    try {
      await expect(editPostHeading).toBeVisible({ timeout: 3000 });
      isEditPostModalVisible = true;
    } catch { /* modal didn't open in time */ }
    expect.soft(isEditPostModalVisible, "Edit post modal should open from Post options menu").toBeTruthy();

    if (isEditPostModalVisible) {
      await page.getByRole("button", { name: "Cancel" }).click();

      await ownerCard.getByRole("button", { name: "Post options" }).click();
      await ownerCard.getByRole("button", { name: "Edit" }).click();

      const editedOwnerContent = `${seed.alicePostContent} edited`;
      await page.getByPlaceholder("What's on your mind?").fill(editedOwnerContent);
      await page.getByRole("button", { name: "Save Changes" }).click();
      await expect(page.getByText(editedOwnerContent)).toBeVisible();
    }

    // Safety: dismiss any open modal before interacting with the page
    const openDialog = page.locator('[role="dialog"]');
    if ((await openDialog.count()) > 0 && (await openDialog.first().isVisible())) {
      await openDialog.getByRole("button", { name: "Close" }).click();
    }

    const temporaryPostText = `UI delete me post ${seed.stamp}`;
    const createCard = page
      .locator("section")
      .filter({ has: page.getByPlaceholder("Share what you're building, learning, or feeling...") })
      .first();
    await createCard.getByPlaceholder("Share what you're building, learning, or feeling...").fill(temporaryPostText);
    await createCard.getByRole("button", { name: /post/i }).click();

    const temporaryCard = page.locator("article").filter({ hasText: temporaryPostText }).first();
    await expect(temporaryCard).toBeVisible();

    await temporaryCard.getByRole("button", { name: "Post options" }).click();
    page.once("dialog", (dialog) => dialog.accept());
    await temporaryCard.getByRole("button", { name: "Delete" }).click();
    await expect(page.locator("article").filter({ hasText: temporaryPostText })).toHaveCount(0);

    await page.locator("a").filter({ hasText: seed.bobPostContent }).first().click();
    await expect(page).toHaveURL(/\/posts\//);

    const commentText = `UI comment ${seed.stamp}`;
    await page.getByPlaceholder("Write a comment").fill(commentText);
    await page.getByRole("button", { name: "Send" }).first().click();

    const commentArticle = page.locator("article").filter({ hasText: commentText }).first();
    await expect(commentArticle).toBeVisible();

    const commentLikeButton = commentArticle.locator("button").first();
    await commentLikeButton.click();

    await commentArticle.getByRole("button", { name: "Reply" }).click();

    const replyText = `UI reply ${seed.stamp}`;
    await page.getByPlaceholder(/Reply to/).fill(replyText);
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText(replyText)).toBeVisible();

    const repliesToggle = commentArticle.getByRole("button", { name: /Hide replies|View replies/i });
    if ((await repliesToggle.count()) > 0) {
      await repliesToggle.click();
      await repliesToggle.click();
    }

    const replyArticle = page.locator("article").filter({ hasText: replyText }).first();
    await expect(replyArticle).toBeVisible();

    const replyLikeButton = replyArticle.locator("button").first();
    await replyLikeButton.click();

    const commentOptionsButton = commentArticle.getByRole("button", { name: "Comment options" });
    await commentOptionsButton.hover();
    await commentArticle.getByRole("button", { name: "Edit" }).click();

    const editedCommentText = `${commentText} edited`;
    await page.getByPlaceholder("Edit your comment...").fill(editedCommentText);
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(page.getByText(editedCommentText)).toBeVisible();

    const replyOptionsButton = replyArticle.getByRole("button", { name: "Reply options" });
    await replyOptionsButton.hover();
    page.once("dialog", (dialog) => dialog.accept());
    await replyArticle.getByRole("button", { name: "Delete" }).click();

    await commentOptionsButton.hover();
    page.once("dialog", (dialog) => dialog.accept());
    await commentArticle.getByRole("button", { name: "Delete" }).click();
    await expect(page.locator("article").filter({ hasText: editedCommentText })).toHaveCount(0);
  });

  test("04. Profile, follow/block, and connections buttons", async ({ page }) => {
    await loginWithUi(page, seed.alice.email, MAIN_PASSWORD);
    await page.goto(`/profile/${seed.bob.username}`);

    await expect(page).toHaveURL(new RegExp(`/profile/${seed.bob.username}`));

    const followButton = page.getByRole("button", { name: /Follow|Unfollow/i }).first();
    await expect(followButton).toBeVisible();

    const initialFollowLabel = ((await followButton.textContent()) ?? "").trim();
    const expectedLabelAfterFollow = initialFollowLabel === "Follow" ? "Unfollow" : "Follow";
    await followButton.click();

    // Wait for the API to complete and UI to update
    try {
      await expect(page.getByRole("button", { name: expectedLabelAfterFollow }).first()).toBeVisible({ timeout: 8000 });
    } catch { /* soft fail handled below */ }

    const followAfterClick = page.getByRole("button", { name: /Follow|Unfollow/i }).first();
    await expect(followAfterClick).toBeVisible();
    const nextFollowLabel = ((await followAfterClick.textContent()) ?? "").trim();
    expect.soft(nextFollowLabel !== initialFollowLabel, "Follow button should toggle after click").toBeTruthy();

    await followAfterClick.click();
    // Wait for follow state to toggle back
    try {
      await expect(page.getByRole("button", { name: initialFollowLabel }).first()).toBeVisible({ timeout: 8000 });
    } catch { /* ignore */ }

    const blockButton = page.getByRole("button", { name: /Block|Unblock/ }).first();
    await blockButton.click();
    // Wait for block to complete and Unblock button to appear
    let isUnblockVisible = false;
    try {
      await expect(page.getByRole("button", { name: "Unblock" })).toBeVisible({ timeout: 8000 });
      isUnblockVisible = true;
    } catch { /* soft fail handled below */ }
    expect.soft(isUnblockVisible, "Block button should switch to Unblock").toBeTruthy();
    if (isUnblockVisible) {
      await page.getByRole("button", { name: "Unblock" }).click();
      await expect(page.getByRole("button", { name: "Block" })).toBeVisible({ timeout: 8000 });
    }

    await page.getByRole("link", { name: /Followers/i }).click();
    await expect(page).toHaveURL(/\/followers/);

    const loadMoreButton = page.getByRole("button", { name: "Load more" });
    if ((await loadMoreButton.count()) > 0) {
      await loadMoreButton.click();
    }

    const relationButtons = page.locator("section button").filter({ hasText: /Follow|Unfollow/ });
    if ((await relationButtons.count()) > 0) {
      await relationButtons.first().click();
    }

    await page.getByRole("link", { name: "Back to profile" }).click();
    await expect(page).toHaveURL(new RegExp(`/profile/${seed.bob.username}`));

    await page.getByRole("link", { name: /Following/i }).click();
    await expect(page).toHaveURL(/\/following/);

    const followingButtons = page.locator("section button").filter({ hasText: /Follow|Unfollow/ });
    if ((await followingButtons.count()) > 0) {
      await followingButtons.first().click();
    }
  });

  test("05. Messages, notifications, search, and stories buttons", async ({ page }) => {
    await loginWithUi(page, seed.alice.email, MAIN_PASSWORD);

    await page.getByRole("link", { name: "Messages" }).first().click();
    await expect(page).toHaveURL(/\/messages/);

    const firstConversation = page.locator("div.space-y-2 > button").first();
    await expect(firstConversation).toBeVisible();
    await firstConversation.click();

    const uiMessage = `UI message ${seed.stamp}`;
    await page.getByPlaceholder("Write a message").fill(uiMessage);
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(uiMessage)).toBeVisible();

    await page.getByRole("link", { name: "Notifications" }).first().click();
    await expect(page).toHaveURL(/\/notifications/);

    const firstNotification = page.locator("button.glass-panel").first();
    if ((await firstNotification.count()) > 0) {
      await firstNotification.click();
    }
    await page.getByRole("button", { name: "Mark all read" }).click();

    await page.getByRole("link", { name: "Search" }).first().click();
    await expect(page).toHaveURL(/\/search/);

    await page
      .getByPlaceholder("Search by username, display name, or post content...")
      .fill(seed.bob.username);
    await page.getByRole("button", { name: "Search" }).click();

    const bobResultLink = page.locator(`a[href="/profile/${seed.bob.username}"]`).first();
    await expect(bobResultLink).toBeVisible();
    await bobResultLink.click();
    await expect(page).toHaveURL(new RegExp(`/profile/${seed.bob.username}`));

    await page.getByRole("link", { name: "Feed" }).first().click();
    await expect(page).toHaveURL(/\/feed/);

    const storyLink = page.locator(`a[href="/stories/${seed.bob.id}"]`).first();
    await expect(storyLink).toBeVisible();
    await storyLink.click();
    await expect(page).toHaveURL(new RegExp(`/stories/${seed.bob.id}`));

    const nextButton = page.getByRole("button", { name: "Next" });
    await expect(nextButton).toBeVisible();
    if (await nextButton.isEnabled()) {
      await nextButton.click();
    }

    const previousButton = page.getByRole("button", { name: "Previous" });
    await expect(previousButton).toBeVisible();
    await previousButton.click();
  });

  test("06. Profile edit, password change, and logout/login buttons", async ({ page }) => {
    await loginWithUi(page, seed.alice.email, MAIN_PASSWORD);

    await page.goto("/profile/edit");
    await expect(page).toHaveURL(/\/profile\/edit/);
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page).not.toHaveURL(/\/profile\/edit/);

    await page.goto("/profile/edit");
    await page.getByPlaceholder("Display name").fill(`Alice UI ${seed.stamp}`);
    await page.getByPlaceholder("Tell people about yourself").fill(`Bio updated ${seed.stamp}`);
    await page.getByPlaceholder("City, Country").fill("Bucharest");
    await page.getByPlaceholder("https://example.com").fill("https://example.com/ui");

    const profileFileInputs = page.locator('input[type="file"]');
    await profileFileInputs.nth(0).setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });
    await profileFileInputs.nth(1).setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });

    await page.getByRole("button", { name: "Save changes" }).click();
    const profileUrlPattern = new RegExp(`/profile/${seed.alice.username}`);
    await expect.soft(page, "Saving profile should redirect back to profile page").toHaveURL(profileUrlPattern);

    if (!profileUrlPattern.test(page.url())) {
      await page.goto(`/profile/${seed.alice.username}`);
    }

    const toastCloseButton = page.locator("div.pointer-events-none").locator("button").first();
    if ((await toastCloseButton.count()) > 0) {
      await toastCloseButton.click();
    }

    await page.goto("/settings/password");
    await expect(page).toHaveURL(/\/settings\/password/);

    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill(MAIN_PASSWORD);
    await passwordInputs.nth(1).fill(UPDATED_PASSWORD);
    await passwordInputs.nth(2).fill(UPDATED_PASSWORD);
    await page.getByRole("button", { name: "Change Password" }).click();

    const passwordChangedToast = page.getByText("Password changed successfully");
    const isPasswordChanged = await passwordChangedToast.isVisible().catch(() => false);
    expect.soft(isPasswordChanged, "Change Password should succeed").toBeTruthy();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);

    let loggedWithUpdatedPassword = true;
    try {
      await loginWithUi(page, seed.alice.email, UPDATED_PASSWORD);
    } catch {
      loggedWithUpdatedPassword = false;
      await loginWithUi(page, seed.alice.email, MAIN_PASSWORD);
    }

    expect.soft(loggedWithUpdatedPassword, "Login should work with updated password").toBeTruthy();
    await expect(page).toHaveURL(/\/feed/);
  });
});
