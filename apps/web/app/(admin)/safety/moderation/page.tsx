"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { withPageProtection } from "@/components/withPageProtection";
import { useQuery } from "@tanstack/react-query";
import {
  fetchFlaggedImages,
  fetchFlaggedMessages,
} from "@/lib/api/safety/queries/useModeration";
import {
  useApproveContent,
  useRejectContent,
  useApproveFlaggedImage,
  useRejectFlaggedImage,
} from "@/lib/api/safety/mutations/useModeration";
import AdminImagePreview from "@/components/safety/AdminImagePreview";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import SectionTitle from "@/components/ui/SectionTitle";

type ModerationTab = "images" | "messages";

interface FlaggedMessageDto {
  id: number;
  content: string;
  senderId: number;
  receiverId: number;
}

interface FlaggedImageDto {
  id: number;
  ownerUserId: number;
  filename: string;
  visibility: string;
  moderationStatus: string;
  createdAt?: string;
}

function ModerationPage() {
  const { user } = useAuth();
  const canModerateImages = !!user?.permissions.includes("moderate_images");
  const canModerateMessages = !!user?.permissions.some((permission) =>
    ["edit_content", "delete_content"].includes(permission),
  );

  const [activeTab, setActiveTab] = useState<ModerationTab>(
    canModerateImages ? "images" : "messages",
  );
  const [rejectingImage, setRejectingImage] = useState<FlaggedImageDto | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (activeTab === "images" && !canModerateImages) {
      setActiveTab("messages");
    } else if (activeTab === "messages" && !canModerateMessages) {
      setActiveTab("images");
    }
  }, [activeTab, canModerateImages, canModerateMessages]);

  const imagesQuery = useQuery<FlaggedImageDto[]>({
    queryKey: ["safety", "moderation", "images"],
    queryFn: fetchFlaggedImages,
    enabled: canModerateImages,
  });

  const messagesQuery = useQuery<FlaggedMessageDto[]>({
    queryKey: ["safety", "moderation", "messages"],
    queryFn: fetchFlaggedMessages,
    enabled: canModerateMessages,
  });

  const approveMessage = useApproveContent();
  const rejectMessage = useRejectContent();
  const approveImage = useApproveFlaggedImage();
  const rejectImage = useRejectFlaggedImage();

  const submitImageReject = () => {
    const reason = rejectReason.trim();
    if (!rejectingImage || !reason || rejectImage.isPending) return;

    rejectImage.mutate(
      {
        ownerUserId: rejectingImage.ownerUserId,
        imageId: rejectingImage.id,
        reason,
      },
      {
        onSuccess: () => {
          setRejectingImage(null);
          setRejectReason("");
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <SectionTitle>بررسی محتوا</SectionTitle>

      <div className="flex gap-4 border-b">
        {canModerateImages && (
          <button
            onClick={() => setActiveTab("images")}
            className={`pb-2 px-4 ${
              activeTab === "images"
                ? "border-b-2 border-blue-600 font-semibold"
                : "text-gray-500"
            }`}
          >
            تصاویر پرچم‌دار
          </button>
        )}
        {canModerateMessages && (
          <button
            onClick={() => setActiveTab("messages")}
            className={`pb-2 px-4 ${
              activeTab === "messages"
                ? "border-b-2 border-blue-600 font-semibold"
                : "text-gray-500"
            }`}
          >
            پیام‌های پرچم‌دار
          </button>
        )}
      </div>

      {activeTab === "images" && canModerateImages && (
        <div>
          {imagesQuery.isLoading && <Skeleton className="h-40" />}
          {imagesQuery.isError && (
            <ErrorState
              message="خطا در بارگذاری تصاویر"
              onRetry={() => imagesQuery.refetch()}
            />
          )}
          {imagesQuery.data?.length === 0 && (
            <p className="text-gray-500">هیچ تصویر پرچم‌داری وجود ندارد</p>
          )}
          {!!imagesQuery.data?.length && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {imagesQuery.data.map((img) => (
                <div
                  key={`${img.ownerUserId}-${img.id}`}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow p-2"
                >
                  <AdminImagePreview
                    ownerUserId={img.ownerUserId}
                    imageId={img.id}
                    className="w-full h-36 rounded object-cover"
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    شناسه کاربر: {img.ownerUserId} · تصویر: {img.id}
                  </p>
                  <div className="flex justify-between gap-2 mt-2">
                    <button
                      onClick={() =>
                        approveImage.mutate({
                          ownerUserId: img.ownerUserId,
                          imageId: img.id,
                        })
                      }
                      disabled={approveImage.isPending}
                      className="text-xs px-3 py-1 bg-green-600 text-white rounded disabled:opacity-50"
                    >
                      تأیید
                    </button>
                    <button
                      onClick={() => {
                        setRejectingImage(img);
                        setRejectReason("");
                      }}
                      disabled={rejectImage.isPending}
                      className="text-xs px-3 py-1 bg-red-600 text-white rounded disabled:opacity-50"
                    >
                      رد
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "messages" && canModerateMessages && (
        <div>
          {messagesQuery.isLoading && <Skeleton className="h-40" />}
          {messagesQuery.isError && (
            <ErrorState
              message="خطا در بارگذاری پیام‌ها"
              onRetry={() => messagesQuery.refetch()}
            />
          )}
          {messagesQuery.data?.length === 0 && (
            <p className="text-gray-500">هیچ پیام پرچم‌داری وجود ندارد</p>
          )}
          {!!messagesQuery.data?.length && (
            <div className="space-y-3">
              {messagesQuery.data.map((msg) => (
                <div
                  key={msg.id}
                  className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow"
                >
                  <p className="mb-2 text-sm">{msg.content}</p>
                  <div className="text-xs text-gray-500 mb-2">
                    فرستنده: {msg.senderId} | گیرنده: {msg.receiverId}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => approveMessage.mutate(msg.id)}
                      disabled={approveMessage.isPending}
                      className="text-xs px-3 py-1 bg-green-600 text-white rounded disabled:opacity-50"
                    >
                      تأیید
                    </button>
                    <button
                      onClick={() => rejectMessage.mutate(msg.id)}
                      disabled={rejectMessage.isPending}
                      className="text-xs px-3 py-1 bg-red-600 text-white rounded disabled:opacity-50"
                    >
                      رد
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {rejectingImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 dark:bg-gray-800">
            <h3 className="font-semibold">علت رد تصویر</h3>
            <textarea
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="علت رد را بنویسید..."
              rows={4}
              maxLength={1000}
              className="w-full rounded border p-2 text-sm dark:bg-gray-700"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setRejectingImage(null);
                  setRejectReason("");
                }}
                disabled={rejectImage.isPending}
                className="px-4 py-2 text-sm text-gray-500 disabled:opacity-50"
              >
                لغو
              </button>
              <button
                onClick={submitImageReject}
                disabled={!rejectReason.trim() || rejectImage.isPending}
                className="rounded bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {rejectImage.isPending ? "در حال ثبت..." : "رد کن"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default withPageProtection(ModerationPage, {
  panelPermission: "view_safety_panel",
  itemPermissions: ["edit_content", "delete_content", "moderate_images"],
});
