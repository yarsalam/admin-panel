"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";

interface AdminImagePreviewProps {
  ownerUserId: number;
  imageId: number;
  className?: string;
}

export default function AdminImagePreview({
  ownerUserId,
  imageId,
  className = "w-full h-36 object-cover",
}: AdminImagePreviewProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  const { data: blob, isError, isLoading } = useQuery<Blob>({
    queryKey: ["safety", "admin-image-preview", ownerUserId, imageId, 400],
    queryFn: async () => {
      const response = await apiClient.get(
        `/safety/users/${ownerUserId}/images/${imageId}/preview`,
        {
          params: { size: 400 },
          responseType: "blob",
        },
      );
      return response.data as Blob;
    },
    enabled:
      Number.isSafeInteger(ownerUserId) &&
      ownerUserId > 0 &&
      Number.isSafeInteger(imageId) &&
      imageId > 0,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  });

  useEffect(() => {
    if (!blob) {
      setObjectUrl(null);
      return;
    }

    const url = URL.createObjectURL(blob);
    setObjectUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [blob]);

  if (isLoading) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-100 text-xs text-gray-500`}>
        در حال دریافت تصویر...
      </div>
    );
  }

  if (isError || !objectUrl) {
    return (
      <div className={`${className} flex items-center justify-center bg-gray-100 text-xs text-gray-500`}>
        پیش‌نمایش در دسترس نیست
      </div>
    );
  }

  return <Image src={objectUrl} alt="پیش‌نمایش تصویر کاربر" width={400} height={400} unoptimized className={className} />;
}
