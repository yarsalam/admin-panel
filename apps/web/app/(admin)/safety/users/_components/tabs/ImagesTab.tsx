"use client";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";
import {
  useApproveImage,
  useRejectImage,
} from "@/lib/api/safety/mutations/useUser360Actions";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { useEffect, useRef, useState } from "react";

function ImagePreview({
  userId,
  imageId,
}: {
  userId: number;
  imageId: number;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const objectUrl = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSrc(null);
    setFailed(false);
    apiClient
      .get(`/safety/users/${userId}/images/${imageId}/preview`, {
        responseType: "blob",
      })
      .then((response) => {
        const nextUrl = URL.createObjectURL(response.data);
        if (cancelled) {
          URL.revokeObjectURL(nextUrl);
          return;
        }
        objectUrl.current = nextUrl;
        setSrc(nextUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (objectUrl.current) {
        URL.revokeObjectURL(objectUrl.current);
        objectUrl.current = null;
      }
    };
  }, [userId, imageId]);

  if (failed) {
    return (
      <div className="w-full h-36 flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-xs text-gray-500">
        پیش‌نمایش در دسترس نیست
      </div>
    );
  }
  if (!src) {
    return (
      <div className="w-full h-36 flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-xs text-gray-500">
        در حال بارگذاری تصویر…
      </div>
    );
  }
  return <img src={src} alt="" className="w-full h-36 object-cover" />;
}

export default function ImagesTab({
  userId,
}: {
  userId: number;
  data360: any;
}) {
  const {
    data: images,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["safety", "user", userId, "images"],
    queryFn: () =>
      apiClient.get(`/safety/users/${userId}/images`).then((r) => r.data),
  });

  const approveMutation = useApproveImage(userId);
  const rejectMutation = useRejectImage(userId);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  if (isLoading) return <Skeleton className="h-60" />;
  if (isError) return <ErrorState message="خطا در دریافت تصاویر کاربر" onRetry={refetch} />;
  if (!images?.length)
    return <p className="text-gray-500">هیچ عکسی وجود ندارد</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {images.map((img: any) => (
          <div
            key={img.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-hidden"
          >
            <div className="relative">
              <ImagePreview userId={userId} imageId={img.id} />
              {/* وضعیت */}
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
                تحلیل AI: {img.aiAnalysisStatus === "completed"
                  ? "انجام شد"
                  : img.aiAnalysisStatus === "processing"
                    ? "در حال پردازش"
                    : img.aiAnalysisStatus === "failed"
                      ? "ناموفق"
                      : "در انتظار"}
                {" · "}
                ایمنی: {img.aiSafetyStatus === "clear"
                  ? "بدون هشدار"
                  : img.aiSafetyStatus === "flagged"
                    ? "علامت‌گذاری شده"
                    : img.aiSafetyStatus === "unavailable"
                      ? "سرویس در دسترس نبود"
                      : "نامشخص"}
              </p>
              {typeof img.aiQualityScore === "number" && (
                <p>امتیاز کیفیت: {Math.round(img.aiQualityScore)}</p>
              )}
              {img.aiSafetyDetails?.matchedClasses?.length > 0 && (
                <p className="text-orange-700 dark:text-orange-300">
                  دسته‌های علامت‌گذاری: {img.aiSafetyDetails.matchedClasses.join("، ")}
                </p>
              )}
              {typeof img.aiSafetyDetails?.confidence === "number" && (
                <p>اطمینان تشخیص ایمنی: {Math.round(img.aiSafetyDetails.confidence * 100)}٪</p>
              )}
            </div>
            <div className="p-2 flex gap-1 flex-wrap">
              <button
                onClick={() => {
                  const isClean =
                    img.aiAnalysisStatus === "completed" &&
                    img.aiSafetyStatus === "clear";
                  const isFlagged =
                    img.aiAnalysisStatus === "completed" &&
                    img.aiSafetyStatus === "flagged";
                  if (!isClean && !isFlagged) return;
                  const reason = isFlagged
                    ? window.prompt("دلیل تأیید دستی تصویر علامت‌گذاری‌شده را وارد کنید:")
                    : undefined;
                  if (isFlagged && !reason?.trim()) return;
                  approveMutation.mutate({ imageId: img.id, reason: reason ?? undefined });
                }}
                disabled={
                  approveMutation.isPending ||
                  img.aiAnalysisStatus !== "completed" ||
                  !["clear", "flagged"].includes(img.aiSafetyStatus)
                }
                className="flex-1 text-xs py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
              >
                {img.aiSafetyStatus === "flagged" ? "تأیید با دلیل" : "تأیید"}
              </button>
              <button
                onClick={() => setRejectingId(img.id)}
                className="flex-1 text-xs py-1 bg-red-600 text-white rounded hover:bg-red-700"
              >
                رد
              </button>
              <button
                onClick={() => {
                  apiClient
                    .post(`/safety/users/${userId}/images/${img.id}/requeue`)
                    .then(() => refetch());
                }}
                className="flex-1 text-xs py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Requeue
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal رد کردن */}
      {rejectingId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm space-y-4">
            <h3 className="font-semibold">علت رد</h3>
            <input
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="علت را بنویسید..."
              className="w-full border rounded p-2 text-sm dark:bg-gray-700"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRejectingId(null)}
                className="px-4 py-2 text-sm text-gray-500"
              >
                لغو
              </button>
              <button
                onClick={() => {
                  rejectMutation.mutate({
                    imageId: rejectingId,
                    reason: rejectReason,
                  });
                  setRejectingId(null);
                  setRejectReason("");
                }}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
              >
                رد کن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
