"use client";

import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";
import AdminImagePreview from "@/components/safety/AdminImagePreview";
import {
  useApproveImage,
  useRejectImage,
  useRequeueImage,
} from "@/lib/api/safety/mutations/useUser360Actions";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { useState } from "react";

interface UserImageDto {
  id: number;
  ownerUserId: number;
  filename: string;
  visibility: string;
  approved: boolean;
  moderationStatus: string;
  isMain: boolean;
  aiAnalysisStatus?: string | null;
  aiSafetyStatus?: string | null;
  aiQualityScore?: number | null;
  aiSafetyDetails?: {
    matchedClasses?: string[];
    confidence?: number;
  } | null;
}

export default function ImagesTab({ userId }: { userId: number; data360: unknown }) {
  const {
    data: images,
    isLoading,
    isError,
    refetch,
  } = useQuery<UserImageDto[]>({
    queryKey: ["safety", "user", userId, "images"],
    queryFn: () =>
      apiClient.get(`/safety/users/${userId}/images`).then((r) => r.data),
    enabled: Number.isSafeInteger(userId) && userId > 0,
  });

  const approveMutation = useApproveImage(userId);
  const rejectMutation = useRejectImage(userId);
  const requeueMutation = useRequeueImage(userId);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const submitReject = () => {
    const reason = rejectReason.trim();
    if (rejectingId === null || !reason || rejectMutation.isPending) return;

    rejectMutation.mutate(
      { imageId: rejectingId, reason },
      {
        onSuccess: () => {
          setRejectingId(null);
          setRejectReason("");
        },
      },
    );
  };

  const submitApprove = (img: UserImageDto) => {
    const analysisCompleted = img.aiAnalysisStatus === "completed";
    const isClean = analysisCompleted && img.aiSafetyStatus === "clear";
    const isFlagged = analysisCompleted && img.aiSafetyStatus === "flagged";

    if (!isClean && !isFlagged) return;

    const reason = isFlagged
      ? window.prompt("دلیل تأیید دستی تصویر علامت‌گذاری‌شده را وارد کنید:")
      : undefined;

    if (isFlagged && !reason?.trim()) return;

    approveMutation.mutate({
      imageId: img.id,
      reason: reason?.trim() || undefined,
    });
  };

  if (isLoading) return <Skeleton className="h-60" />;
  if (isError) return <ErrorState message="خطا در دریافت تصاویر کاربر" onRetry={refetch} />;
  if (!images?.length) return <p className="text-gray-500">هیچ عکسی وجود ندارد</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {images.map((img) => {
          const canApprove =
            img.aiAnalysisStatus === "completed" &&
            ["clear", "flagged"].includes(img.aiSafetyStatus ?? "");

          return (
            <div
              key={img.id}
              className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden"
            >
              <div className="relative">
                <AdminImagePreview
                  ownerUserId={img.ownerUserId || userId}
                  imageId={img.id}
                />
                <span
                  className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full font-medium ${
                    img.moderationStatus === "approved"
                      ? "bg-green-100 text-green-700"
                      : img.moderationStatus === "rejected"
                        ? "bg-red-100 text-red-700"
                        : img.moderationStatus === "flagged"
                          ? "bg-orange-100 text-orange-700"
                          : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {img.moderationStatus ?? "pending"}
                </span>
                {img.isMain && (
                  <span className="absolute top-2 left-2 text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    اصلی
                  </span>
                )}
              </div>

              <div className="px-2 pb-1 text-xs text-gray-600 dark:text-gray-300 space-y-1">
                <p>
                  تحلیل AI: {
                    img.aiAnalysisStatus === "completed"
                      ? "انجام شد"
                      : img.aiAnalysisStatus === "processing"
                        ? "در حال پردازش"
                        : img.aiAnalysisStatus === "failed"
                          ? "ناموفق"
                          : "در انتظار"
                  }
                  {" · "}
                  ایمنی: {
                    img.aiSafetyStatus === "clear"
                      ? "بدون هشدار"
                      : img.aiSafetyStatus === "flagged"
                        ? "علامت‌گذاری شده"
                        : img.aiSafetyStatus === "unavailable"
                          ? "سرویس در دسترس نبود"
                          : "نامشخص"
                  }
                </p>

                {typeof img.aiQualityScore === "number" && (
                  <p>امتیاز کیفیت: {Math.round(img.aiQualityScore)}</p>
                )}

                {!!img.aiSafetyDetails?.matchedClasses?.length && (
                  <p className="text-orange-700 dark:text-orange-300">
                    دسته‌های علامت‌گذاری: {img.aiSafetyDetails.matchedClasses.join("، ")}
                  </p>
                )}

                {typeof img.aiSafetyDetails?.confidence === "number" && (
                  <p>
                    اطمینان تشخیص ایمنی:{" "}
                    {Math.round(img.aiSafetyDetails.confidence * 100)}٪
                  </p>
                )}
              </div>

              <div className="p-2 flex gap-1 flex-wrap">
                <button
                  onClick={() => submitApprove(img)}
                  disabled={
                    approveMutation.isPending ||
                    img.moderationStatus === "approved" ||
                    !canApprove
                  }
                  className="flex-1 text-xs py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                  title={!canApprove ? "تأیید پس از تکمیل تحلیل AI و تعیین وضعیت ایمنی ممکن است" : undefined}
                >
                  {img.aiSafetyStatus === "flagged" ? "تأیید با دلیل" : "تأیید"}
                </button>

                <button
                  onClick={() => {
                    setRejectingId(img.id);
                    setRejectReason("");
                  }}
                  disabled={rejectMutation.isPending}
                  className="flex-1 text-xs py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                >
                  رد
                </button>

                <button
                  onClick={() => requeueMutation.mutate(img.id)}
                  disabled={requeueMutation.isPending}
                  className="flex-1 text-xs py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {requeueMutation.isPending ? "در حال ارسال..." : "پردازش مجدد"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {rejectingId !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm space-y-4">
            <h3 className="font-semibold">علت رد تصویر</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="علت رد را بنویسید..."
              maxLength={1000}
              rows={4}
              className="w-full border rounded p-2 text-sm dark:bg-gray-700"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setRejectingId(null);
                  setRejectReason("");
                }}
                disabled={rejectMutation.isPending}
                className="px-4 py-2 text-sm text-gray-500 disabled:opacity-50"
              >
                لغو
              </button>
              <button
                onClick={submitReject}
                disabled={!rejectReason.trim() || rejectMutation.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
              >
                {rejectMutation.isPending ? "در حال ثبت..." : "رد کن"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
