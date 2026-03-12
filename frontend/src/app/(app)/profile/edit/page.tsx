"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { usersService } from "@/services/users-service";
import { useAuthStore } from "@/store/auth-store";
import { useToastStore } from "@/store/toast-store";

export default function EditProfilePage() {
  const router = useRouter();
  const pushToast = useToastStore((state) => state.push);

  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [profileUsername, setProfileUsername] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const me = await usersService.getMe();
        setProfileUsername(me.username);
        setDisplayName(me.displayName || "");
        setBio(me.bio || "");
        setLocation(me.location || "");
        setWebsite(me.website || "");
        setBirthDate(me.birthDate ? me.birthDate.slice(0, 10) : "");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);

    try {
      await usersService.updateProfile({
        displayName: displayName || undefined,
        bio: bio || undefined,
        location: location || undefined,
        website: website || undefined,
        birthDate: birthDate ? `${birthDate}T00:00:00.000Z` : undefined,
      });

      if (avatarFile) {
        await usersService.updateAvatar(avatarFile);
      }

      if (coverFile) {
        await usersService.updateCover(coverFile);
      }

      pushToast("Profile updated", "success");
      router.replace(`/profile/${profileUsername || "me"}`);
    } catch (error) {
      pushToast(error instanceof Error ? error.message : "Failed to update profile", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingScreen label="Loading profile editor" />;

  return (
    <>
      <section className="glass-panel p-5">
        <h1 className="page-title">Edit Profile</h1>
        <p className="page-subtitle">Update personal details, avatar and cover image.</p>
      </section>

      <form onSubmit={submit} className="glass-panel space-y-4 p-5">
        <div>
          <label className="mb-1 block text-sm font-medium">Nume si prenume</label>
          <Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Ex: Popescu Andrei" />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Bio</label>
          <textarea
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            className="h-24 w-full resize-none rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            placeholder="Tell people about yourself"
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Location</label>
            <Input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City, Country" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Website</label>
            <Input value={website} onChange={(event) => setWebsite(event.target.value)} placeholder="https://example.com" />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Data nasterii (optional)</label>
          <Input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="rounded-xl border border-[var(--border)] bg-white p-3 text-sm">
            <span className="mb-1 block font-medium">Avatar</span>
            <input type="file" accept="image/*" onChange={(event) => setAvatarFile(event.target.files?.[0] || null)} />
          </label>
          <label className="rounded-xl border border-[var(--border)] bg-white p-3 text-sm">
            <span className="mb-1 block font-medium">Cover</span>
            <input type="file" accept="image/*" onChange={(event) => setCoverFile(event.target.files?.[0] || null)} />
          </label>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </>
  );
}
