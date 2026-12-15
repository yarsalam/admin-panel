"use client";
import { useState } from "react";
import ProfileCard from "@/components/safety/ProfileCard";
import {
  useFlagDevice,
  useRevokeDevice,
  useOverrideTrust,
} from "@/lib/api/safety/mutations/useUser360Actions";

export default function OverviewTab({
  userId,
  data360,
}: {
  userId: number;
  data360: any;
}) {
  const { profile, trust, badges } = data360;
  const personality = data360?.personality ?? null;
  const devices = Array.isArray(data360?.devices) ? data360.devices : [];
  const phones = Array.isArray(data360?.phones) ? data360.phones : [];

  const flagDevice = useFlagDevice(userId);
  const revokeDevice = useRevokeDevice(userId);
  const overrideTrust = useOverrideTrust(userId);

  const [trustOverride, setTrustOverride] = useState(false);
  const [newScore, setNewScore] = useState("");
  const [reason, setReason] = useState("");

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* پروفایل */}
      <div className="md:col-span-2">
        <ProfileCard user={profile} />
      </div>

      {/* Trust */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow space-y-3">
        <h3 className="font-semibold text-sm text-gray-500">امتیاز اعتماد</h3>
        <div className="flex items-end gap-4">
          <div className="text-center">
            <p className="text-3xl font-bold text-blue-600">
              {trust?.trustScore ?? "—"}
            </p>
            <p className="text-xs text-gray-400">Trust</p>
          </div>
          <div className="text-center">
            <p
              className={`text-3xl font-bold ${(trust?.deviceRisk ?? 0) > 50 ? "text-red-500" : "text-green-500"}`}
            >
              {trust?.deviceRisk ?? "—"}
            </p>
            <p className="text-xs text-gray-400">Device Risk</p>
          </div>
        </div>
        <button
          onClick={() => setTrustOverride((v) => !v)}
          className="text-xs px-3 py-1 border rounded hover:bg-gray-50 dark:hover:bg-gray-700"
        >
          Override دستی
        </button>
        {trustOverride && (
          <div className="space-y-2 pt-2 border-t dark:border-gray-700">
            <input
              type="number"
              min={0}
              max={100}
              value={newScore}
              onChange={(e) => setNewScore(e.target.value)}
              placeholder="امتیاز (0-100)"
              className="w-full border rounded p-1.5 text-sm dark:bg-gray-700"
            />
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="دلیل"
              className="w-full border rounded p-1.5 text-sm dark:bg-gray-700"
            />
            <button
              onClick={() => {
                overrideTrust.mutate({ score: +newScore, reason });
                setTrustOverride(false);
              }}
              disabled={!newScore || !reason}
              className="w-full py-1.5 bg-blue-600 text-white text-sm rounded disabled:opacity-50"
            >
              ذخیره
            </button>
          </div>
        )}
      </div>

      {/* Badges (notification counts) */}
      {badges && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
          <h3 className="font-semibold text-sm text-gray-500 mb-3">
            Badge Counts
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            {Object.entries(badges).map(([k, v]) => (
              <div key={k}>
                <p className="text-xl font-bold text-blue-600">{String(v)}</p>
                <p className="text-xs text-gray-500">{k}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* دستگاه‌ها */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
        <h3 className="font-semibold text-sm text-gray-500 mb-3">
          دستگاه‌ها ({devices.length})
        </h3>
        <ul className="space-y-2">
          {devices.slice(0, 5).map((d: any) => (
            <li
              key={d.id ?? d.deviceId}
              className="flex items-center justify-between text-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${d.isFlagged ? "bg-red-500" : d.isOnline ? "bg-green-500" : "bg-gray-400"}`}
                />
                <span className="truncate max-w-[120px]">
                  {d.model ?? d.deviceId}
                </span>
                <span className="text-xs text-gray-400">{d.platform}</span>
              </div>
              <div className="flex gap-1">
                {!d.isFlagged && (
                  <button
                    onClick={() =>
                      flagDevice.mutate({
                        deviceId: d.deviceId,
                        reason: "مشکوک - ادمین",
                      })
                    }
                    className="text-xs px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded"
                  >
                    Flag
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm("دسترسی لغو شود؟"))
                      revokeDevice.mutate(d.deviceId);
                  }}
                  className="text-xs px-1.5 py-0.5 bg-red-100 text-red-700 rounded"
                >
                  لغو
                </button>
              </div>
            </li>
          ))}
          {devices.length === 0 && (
            <li className="text-gray-500 text-xs">دستگاهی ثبت نشده</li>
          )}
        </ul>
      </div>

      {/* شماره‌ها */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
        <h3 className="font-semibold text-sm text-gray-500 mb-3">
          شماره‌های تلفن ({phones.length})
        </h3>
        <ul className="space-y-2">
          {phones.map((p: any) => (
            <li
              key={p.id}
              className="flex items-center justify-between text-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${p.isVerified ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}
                >
                  {p.isVerified ? "تأیید شده" : "تأیید نشده"}
                </span>
                <span dir="ltr">{p.phone}</span>
              </div>
              {p.isActive && (
                <span className="text-xs text-blue-500">فعال</span>
              )}
            </li>
          ))}
          {phones.length === 0 && (
            <li className="text-gray-500 text-xs">شماره‌ای ثبت نشده</li>
          )}
        </ul>
      </div>

      {/* Personality privacy-safe operational status only */}
      {personality && (
        <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded-xl p-4 shadow space-y-4">
          <div>
            <h3 className="font-semibold text-sm text-gray-500">
              وضعیت رضایت و ارزیابی شخصیت
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              فقط اطلاعات عملیاتی نمایش داده می‌شود؛ نمره‌ها، شواهد و متن‌های منبع در پنل مدیریت قابل مشاهده نیستند.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="rounded-lg border dark:border-gray-700 p-3 space-y-2">
              <h4 className="font-medium text-sm">تطبیق شخصیت (Matching)</h4>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">رضایت</span>
                <span>{personality.matching?.consentEnabled ? "فعال" : "غیرفعال"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">منبع انتخاب‌شده</span>
                <span>{personality.matching?.assessmentSource ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">وضعیت ارزیابی</span>
                <span>{personality.matching?.assessmentStatus ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">منبع ارزیابی</span>
                <span className="text-left break-all">{personality.matching?.assessmentSource ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">مجاز برای Matching</span>
                <span>{personality.matching?.eligible ? "بله" : "خیر"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">نسخه سیاست رضایت</span>
                <span>{personality.matching?.consentPolicyVersion ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان ثبت رضایت</span>
                <span>{personality.matching?.consentGrantedAt ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان لغو رضایت</span>
                <span>{personality.matching?.consentRevokedAt ?? "—"}</span>
              </div>
            </section>

            <section className="rounded-lg border dark:border-gray-700 p-3 space-y-2">
              <h4 className="font-medium text-sm">تحلیل متنی (Text Analysis)</h4>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">رضایت</span>
                <span>{personality.textAnalysis?.consentEnabled ? "فعال" : "غیرفعال"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">وضعیت تحلیل</span>
                <span>{personality.textAnalysis?.assessmentStatus ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان آخرین تحلیل</span>
                <span>{personality.textAnalysis?.assessedAt ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">کالیبره‌شده</span>
                <span>{personality.textAnalysis?.calibrated ? "بله" : "خیر"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">مجاز برای Matching</span>
                <span>{personality.textAnalysis?.matchingEligible ? "بله" : "خیر"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">نسخه سیاست رضایت</span>
                <span>{personality.textAnalysis?.consentPolicyVersion ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان ثبت رضایت</span>
                <span>{personality.textAnalysis?.consentGrantedAt ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان لغو رضایت</span>
                <span>{personality.textAnalysis?.consentRevokedAt ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">دامنه منابع مجاز</span>
                <span className="text-left">{Array.isArray(personality.textAnalysis?.sourceScopes) ? personality.textAnalysis.sourceScopes.join("، ") : "—"}</span>
              </div>
            </section>

            <section className="rounded-lg border dark:border-gray-700 p-3 space-y-2">
              <h4 className="font-medium text-sm">پرسش‌نامه BFI-29</h4>
              <p className="text-xs text-gray-400">
                فقط وضعیت عملیاتی نمایش داده می‌شود؛ پاسخ‌ها و نمره‌های شخصیت برای مدیر قابل مشاهده نیستند.
              </p>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">رضایت مستقل</span>
                <span>{personality.questionnaire?.consentEnabled ? "فعال" : "غیرفعال"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">وضعیت ارزیابی</span>
                <span>{personality.questionnaire?.assessmentStatus ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">نسخه ابزار</span>
                <span>{personality.questionnaire?.instrumentVersion ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">وضعیت مجموعه گویه‌ها</span>
                <span>{personality.questionnaire?.itemSetStatus ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان آخرین ارزیابی</span>
                <span>{personality.questionnaire?.assessedAt ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">مجاز برای Matching</span>
                <span>خیر</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان ثبت رضایت</span>
                <span>{personality.questionnaire?.consentGrantedAt ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان لغو رضایت</span>
                <span>{personality.questionnaire?.consentRevokedAt ?? "—"}</span>
              </div>
            </section>

            <section className="rounded-lg border dark:border-gray-700 p-3 space-y-2">
              <h4 className="font-medium text-sm">مقایسه کمکی منابع شخصیت‌شناسی</h4>
              <p className="text-xs text-gray-400">
                فقط وضعیت گزارش و نام منابع نمایش داده می‌شود؛ نمره‌ها، پاسخ‌ها، نقل‌قول‌ها و متن‌های منبع در پنل مدیریت قابل مشاهده نیستند.
              </p>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">وضعیت گزارش</span>
                <span>{personality.combined?.assessmentStatus ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">زمان ساخت</span>
                <span>{personality.combined?.assessedAt ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">منابع دارای رضایت فعال</span>
                <span className="text-left">{Array.isArray(personality.combined?.sourceTypes) ? personality.combined.sourceTypes.join("، ") : "—"}</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">کالیبره‌شده</span>
                <span>خیر</span>
              </div>
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-gray-500">مجاز برای Matching</span>
                <span>خیر</span>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
