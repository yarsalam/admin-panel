import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../../client";
import toast from "react-hot-toast";

const resolveTicket = (id: number, resolution: string) =>
  apiClient.post(`/safety/tickets/${id}/resolve`, { resolution }).then((r) => r.data);

const addTicketMessage = (id: number, content: string) =>
  apiClient.post(`/safety/tickets/${id}/message`, { content }).then((r) => r.data);

const reAnalyzeTicket = (id: number) =>
  apiClient.post(`/safety/tickets/${id}/re-analyze`, {}).then((r) => r.data);

export function useResolveTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolution }: { id: number; resolution: string }) =>
      resolveTicket(id, resolution),
    onSuccess: () => {
      toast.success("تیکت با موفقیت بسته شد");
      queryClient.invalidateQueries({ queryKey: ["safety", "tickets"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "خطا"),
  });
}

export function useAddTicketMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      content,
    }: {
      id: number;
      content: string;
    }) => addTicketMessage(id, content),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["safety", "tickets", variables.id] });
    },
  });
}

export function useReAnalyzeTicket() {
  return useMutation({
    mutationFn: ({ id }: { id: number }) => reAnalyzeTicket(id),
    onSuccess: () => toast.success("تحلیل مجدد انجام شد"),
    onError: () => toast.error("خطا در تحلیل"),
  });
}