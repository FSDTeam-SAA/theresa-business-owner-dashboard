"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import {
  EmptyState,
  ErrorState,
  LoadingRows,
} from "@/components/shared/query-states";
import { UserAvatar } from "@/components/shared/user-avatar";
import { asRef, fullName } from "@/lib/format";
import { getErrorMessage, getErrorStatus } from "@/lib/http";
import { cn } from "@/lib/utils";
import {
  useCreateReview,
  useEngagementDetail,
  useReviewedEngagements,
} from "../api";
import {
  reviewSchema,
  type ReviewFormValues,
  type ReviewPayload,
} from "../schema";
import {
  COMMENT_MAX_LENGTH,
  isAlreadyReviewedError,
  markEngagementReviewed,
} from "../utils";
import { REVIEWS_HEADER } from "./reviews-page";
import { StarRatingInput } from "./stars";

const backLink =
  "inline-flex h-[48px] items-center justify-center rounded-[8px] bg-brand-900 px-10 font-onest text-[16px] leading-[1.2] font-medium text-mist hover:bg-brand-800";

function ReviewForm({
  engagementId,
  name,
  avatar,
}: {
  engagementId: string;
  name: string;
  avatar?: string;
}) {
  const router = useRouter();
  const createReview = useCreateReview();
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReviewFormValues, unknown, ReviewPayload>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
  });
  const commentLength = useWatch({ control, name: "comment" })?.length ?? 0;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createReview.mutateAsync({ engagementId, ...values });
      markEngagementReviewed(engagementId);
      toast.success(`Thanks! Your review of ${name} was saved.`);
      router.push("/dashboard/reviews");
    } catch (error) {
      if (isAlreadyReviewedError(error)) {
        markEngagementReviewed(engagementId);
        toast.info(getErrorMessage(error));
        router.push("/dashboard/reviews");
        return;
      }
      toast.error(getErrorMessage(error, "Could not save your review."));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={`Review ${name}`}
      className="rounded-[12px] border-t-4 border-brand-900 shadow-[4px_4px_10px_0px_rgba(0,0,0,0.1)]"
    >
      <div className="flex flex-col items-start gap-6 rounded-[12px] bg-white p-4 sm:p-6">
        <div className="flex w-full items-center gap-2.5 border-b border-[#c3c3c3] pb-4">
          <UserAvatar name={name} src={avatar} size={40} />
          <p className="min-w-0 flex-1 truncate font-onest text-[16px] leading-[1.2] font-medium text-[#031c1b]">
            {name}
          </p>
        </div>

        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <StarRatingInput
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.rating)}
                describedBy={errors.rating ? "rating-error" : undefined}
              />
              {errors.rating ? (
                <p
                  id="rating-error"
                  role="alert"
                  className="font-onest text-[14px] text-alert"
                >
                  {errors.rating.message}
                </p>
              ) : null}
            </div>
          )}
        />

        <div className="flex w-full flex-col gap-3">
          <label
            htmlFor="review-comment"
            className="font-onest text-[16px] leading-[1.2] font-normal text-[#6a6a6a]"
          >
            Comment
          </label>
          <textarea
            id="review-comment"
            {...register("comment")}
            maxLength={COMMENT_MAX_LENGTH}
            aria-invalid={Boolean(errors.comment) || undefined}
            aria-describedby="review-comment-help"
            placeholder={`Share what it was like to work with ${name}.`}
            className={cn(
              "h-[120px] w-full resize-y rounded-[8px] border border-[#c3c3c3] p-4 font-onest text-[16px] leading-[1.2] font-light text-ink outline-none placeholder:text-[#999] focus-visible:border-brand-400",
              errors.comment && "border-alert",
            )}
          />
          <div
            id="review-comment-help"
            className="flex justify-between gap-4 font-onest text-[14px] leading-[1.2]"
          >
            <span
              role={errors.comment ? "alert" : undefined}
              className="text-alert"
            >
              {errors.comment?.message}
            </span>
            <span className="shrink-0 font-light text-grey-200">
              {commentLength}/{COMMENT_MAX_LENGTH}
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-[13px] sm:w-auto sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={createReview.isPending}
            className="flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[8px] bg-brand-900 px-8 font-onest text-[16px] leading-[1.2] font-normal text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:cursor-wait disabled:opacity-60 sm:w-[211px]"
          >
            {createReview.isPending ? "Saving…" : "Save review"}
          </button>
          <Link
            href="/dashboard/reviews"
            className="flex h-[48px] w-full items-center justify-center rounded-[8px] border border-[#64748b] px-4 py-2 font-onest text-[16px] leading-[1.2] font-medium text-[#6a6a6a] hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 sm:w-[234px]"
          >
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}

export function WriteReviewPage({ engagementId }: { engagementId: string }) {
  const { data, isPending, isError, error, refetch } =
    useEngagementDetail(engagementId);
  const reviewed = useReviewedEngagements();

  let body: React.ReactNode;
  if (isPending) body = <LoadingRows rows={1} rowClassName="h-[360px]" />;
  else if (isError)
    body =
      getErrorStatus(error) === 404 || getErrorStatus(error) === 403 ? (
        <EmptyState
          title="Contract not found"
          description="This contract does not exist or is not one of yours."
          action={
            <Link href="/dashboard/reviews" className={backLink}>
              Back to Reviews
            </Link>
          }
        />
      ) : (
        <ErrorState
          message={getErrorMessage(error)}
          onRetry={() => refetch()}
        />
      );
  else if (data.status !== "completed")
    body = (
      <EmptyState
        title="This contract is not completed yet"
        description="Reviews unlock when a contract is completed. Come back once the work is wrapped up."
        action={
          <Link href="/dashboard/reviews" className={backLink}>
            Back to Reviews
          </Link>
        }
      />
    );
  else if (reviewed.has(data._id))
    body = (
      <EmptyState
        title="You already reviewed this contract"
        description="Thanks for sharing your feedback."
        action={
          <Link href="/dashboard/reviews" className={backLink}>
            Back to Reviews
          </Link>
        }
      />
    );
  else {
    const bookkeeper = asRef(data.bookkeeperId);
    body = (
      <ReviewForm
        engagementId={data._id}
        name={fullName(bookkeeper, "Your bookkeeper")}
        avatar={bookkeeper?.profilePicture}
      />
    );
  }

  return (
    <>
      <DashboardHeader
        {...REVIEWS_HEADER}
        compact
        back={{ href: "/dashboard/reviews", label: "Back to Reviews" }}
      />
      <div className="mx-auto w-full max-w-[1534px] px-4 py-[22px] sm:px-6">
        {body}
      </div>
    </>
  );
}
