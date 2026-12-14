import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../client";
import toast from "react-hot-toast";

const approveContent = (id: number) =>
  apiClient.post(`/safety/moderation/approve/message/${id}`).then((r) => r.data);

const rejectContent = (id: number) =>
  apiClient.post(`/safety/moderation/reject/message/${id}`).then((r) => r.data);

const approveFlaggedImage = (ownerUserId: number, imageId: number) =>
  apiClient
    .post(`/safety/users/${ownerUserId}/images/${imageId}/approve`)
    .then((r) => r.data);

const rejectFlaggedImage = (
  ownerUserId: number,
  imageId: number,
  reason: string,
) =>
  apiClient
    .post(`/safety/users/${ownerUserId}/images/${imageId}/reject`, { reason })
    .then((r) => r.data);

const manualCheck = (text: string, senderId: number, receiverId: number) =>
  apiClient.post("/safety/moderation/check", { text, senderId, receiverId }).then((r) => r.data);

const clearModerationCache = () =>
  apiClient.post("/safety/moderation/cache/clear").then((r) => r.data);

export function useApproveContent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => approveContent(id),
    onSuccess: () => {
      toast.success("پیام تأیید شد");
      queryClient.invalidateQueries({ queryKey: ["safety", "moderation", "messages"] });
    },
    onError: () => toast.error("خطا در تأیید پیام"),
  });
}

export function useRejectContent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => rejectContent(id),
    onSuccess: () => {
      toast.success("پیام رد شد");
      queryClient.invalidateQueries({ queryKey: ["safety", "moderation", "messages"] });
    },
    onError: () => toast.error("خطا در رد پیام"),
  });
}

export function useApproveFlaggedImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ownerUserId,
      imageId,
    }: {
      ownerUserId: number;
      imageId: number;
    }) => approveFlaggedImage(ownerUserId, imageId),
    onSuccess: (_data, variables) => {
      toast.success("تصویر تأیید شد");
      queryClient.invalidateQueries({ queryKey: ["safety", "moderation", "images"] });
      queryClient.invalidateQueries({
        queryKey: ["safety", "user", variables.ownerUserId, "images"],
      });
    },
    onError: () => toast.error("خطا در تأیید تصویر"),
  });
}

export function useRejectFlaggedImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ownerUserId,
      imageId,
      reason,
    }: {
      ownerUserId: number;
      imageId: number;
      reason: string;
    }) => rejectFlaggedImage(ownerUserId, imageId, reason.trim()),
    onSuccess: (_data, variables) => {
      toast.success("تصویر رد شد");
      queryClient.invalidateQueries({ queryKey: ["safety", "moderation", "images"] });
      queryClient.invalidateQueries({
        queryKey: ["safety", "user", variables.ownerUserId, "images"],
      });
    },
    onError: () => toast.error("خطا در رد تصویر"),
  });
}

export function useManualCheck() {
  return useMutation({
    mutationFn: ({
      text,
      senderId,
      receiverId,
    }: {
      text: string;
      senderId: number;
      receiverId: number;
    }) => manualCheck(text, senderId, receiverId),
  });
}

export function useClearModerationCache() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clearModerationCache,
    onSuccess: () => {
      toast.success("کش مودریشن پاک شد");
      queryClient.invalidateQueries({ queryKey: ["safety", "moderation"] });
    },
  });
}
