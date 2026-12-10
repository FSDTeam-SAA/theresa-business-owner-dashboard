"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { useBusinessProfile, useCurrentUser } from "@/features/account/api";
import { fullName } from "@/lib/format";
import { getErrorMessage } from "@/lib/http";
import { useSaveProfile } from "../api";
import { validateLogoFile } from "../utils";
import { primaryButton } from "./fields";
import { ProfileBanner, useFilePreview } from "./profile-banner";
import { ProfileEditForm } from "./profile-edit-form";
import { ProfileView, sectionCard } from "./profile-view";

/** No application yet: only the logo (account photo) can be changed here. */
function LogoOnlyCard({ name, logo }: { name: string; logo?: string | null }) {
  const save = useSaveProfile();
  const [file, setFile] = useState<File | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);
  const previewUrl = useFilePreview(file);

  async function upload() {
    if (!file) return;
    try {
      await save.mutateAsync({ patch: {}, logo: file });
      toast.success("Logo updated.");
      setFile(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not upload your logo."));
    }
  }

  return (
    <section aria-label="Business logo" className={sectionCard}>
      <div className="flex w-full flex-col items-center gap-4">
        <ProfileBanner
          name={name}
          src={logo}
          previewUrl={previewUrl}
          disabled={save.isPending}
          pickError={pickError}
          onPick={(picked) => {
            const problem = validateLogoFile(picked);
            setPickError(problem);
            if (problem) toast.error(problem);
            else setFile(picked);
          }}
        />
        {file ? (
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={upload}
              disabled={save.isPending}
              className={primaryButton}
            >
              {save.isPending ? "Uploading…" : "Save logo"}
            </button>
            <button
              type="button"
              onClick={() => setFile(null)}
              disabled={save.isPending}
              className="cursor-pointer font-onest text-[16px] text-muted-text underline-offset-2 hover:underline"
            >
              Discard
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function ProfileTab() {
  const { data: session } = useSession();
  const user = useCurrentUser();
  const profile = useBusinessProfile();
  const [editing, setEditing] = useState(false);

  if (profile.isPending || user.isPending)
    return <LoadingRows rows={2} rowClassName="h-[260px]" />;
  if (profile.isError)
    return (
      <ErrorState
        message={getErrorMessage(profile.error)}
        onRetry={() => profile.refetch()}
      />
    );

  const logo = user.data?.profilePicture;

  if (!profile.data) {
    const name = user.data ? fullName(user.data) : (session?.user?.name ?? "Your business");
    return (
      <div className="flex flex-col gap-6">
        <LogoOnlyCard name={name} logo={logo} />
        <EmptyState
          title="Complete your business application"
          description="Your business profile is created from your application. Submit it to add your business name, description and contact details."
          action={
            <Link
              href="/apply"
              className="inline-flex h-[48px] items-center justify-center rounded-[8px] bg-brand-900 px-10 font-onest text-[16px] leading-[1.2] font-medium text-mist hover:bg-brand-800"
            >
              Start Application
            </Link>
          }
        />
      </div>
    );
  }

  return editing ? (
    <ProfileEditForm
      profile={profile.data}
      logo={logo}
      onDone={() => setEditing(false)}
    />
  ) : (
    <ProfileView profile={profile.data} logo={logo} onEdit={() => setEditing(true)} />
  );
}
