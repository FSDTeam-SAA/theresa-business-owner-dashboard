import Image from "next/image";
import { cn } from "@/lib/utils";
import type { BusinessProfile } from "@/types/domain";
import { companySizeLabel, displayWebsite, isValidWebsite, normalizeWebsite } from "../utils";
import { caslon } from "./fonts";
import { ProfileBanner } from "./profile-banner";

export const sectionCard =
  "flex w-full flex-col gap-6 rounded-[16px] bg-white p-4 drop-shadow-[0px_4px_3px_rgba(0,0,0,0.1)] sm:p-6";

function Detail({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      <dt className="font-onest text-[16px] leading-[1.2] font-normal text-ink">
        {label}
      </dt>
      <dd className="font-onest text-[16px] leading-[1.2] font-light break-words text-ink-400">
        {children}
      </dd>
    </div>
  );
}

export function BusinessName({
  name,
  verified,
}: {
  name: string;
  verified: boolean;
}) {
  return (
    <div className="flex max-w-full items-center justify-center gap-2">
      <h2
        className={cn(
          caslon.className,
          "text-center text-[26px] leading-[1.2] font-semibold text-brand-900 italic sm:text-[32px]",
        )}
      >
        {name}
      </h2>
      {verified ? (
        <Image
          src="/images/dashboard/settings/check-verified.svg"
          alt="Verified business"
          title="Verified business"
          width={24}
          height={24}
          unoptimized
          className="shrink-0"
        />
      ) : null}
    </div>
  );
}

export function ProfileView({
  profile,
  logo,
  onEdit,
}: {
  profile: BusinessProfile;
  logo?: string | null;
  onEdit: () => void;
}) {
  const website = normalizeWebsite(profile.website);
  return (
    <section aria-label="Business profile" className={sectionCard}>
      <div className="flex w-full flex-col items-center">
        <ProfileBanner name={profile.businessName} src={logo} />
        <div className="mt-4 flex w-full max-w-[900px] flex-col items-center gap-6">
          <div className="flex w-full flex-col items-center gap-4">
            <BusinessName
              name={profile.businessName}
              verified={profile.status === "approved"}
            />
            <div className="flex w-full flex-col items-center gap-2 text-center">
              {profile.industry ? (
                <p className="font-onest text-[16px] leading-[1.2] font-normal text-[#2b2b2b]">
                  {profile.industry}
                </p>
              ) : null}
              {profile.anythingElse ? (
                <p className="font-onest text-[14px] leading-[1.4] font-light whitespace-pre-line text-[#9d9d9d]">
                  {profile.anythingElse}
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onEdit}
            className="flex h-[48px] w-full max-w-[340px] cursor-pointer items-center justify-center rounded-[4px] bg-brand-900 p-2.5 font-onest text-[16px] leading-[1.2] font-medium text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            Edit Profile
          </button>
        </div>
      </div>

      <div className="flex w-full flex-col gap-5 rounded-[12px] bg-white p-1 sm:p-5">
        <h3 className="font-onest text-[20px] leading-[1.2] font-medium text-ink sm:text-[24px]">
          Detail Information
        </h3>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Detail label="Company Size">
            {companySizeLabel(profile.numberOfEmployees)}
          </Detail>
          <Detail label="Email">{profile.businessEmail || "—"}</Detail>
          <Detail label="Location">{profile.businessLocation || "—"}</Detail>
          <Detail label="Phone">{profile.businessPhoneNumber || "—"}</Detail>
          <Detail label="Website" className="sm:col-span-2">
            {website && isValidWebsite(website) ? (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-800 underline-offset-2 hover:underline"
              >
                {displayWebsite(profile.website)}
              </a>
            ) : (
              "—"
            )}
          </Detail>
        </dl>
      </div>
    </section>
  );
}
