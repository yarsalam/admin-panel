"use client";
import { withPageProtection } from "@/components/withPageProtection";
import { useQuery } from "@tanstack/react-query";
import {
  fetchContentIdeas,
  fetchBehavioralKeywords,
  fetchKeywordRankings,
  fetchCompetitorAnalysis,
  fetchRecommendations,
  fetchAeoHistory,
  fetchAudienceOverview,
} from "@/lib/api/growth/queries/useSeoStudio";
import { useState } from "react";
import FormInput from "@/components/ui/FormInput";
import CustomButton from "@/components/ui/CustomButton";
import SectionTitle from "@/components/ui/SectionTitle";
import { Skeleton } from "@/components/ui/Skeleton";

function SeoStudioPage() {
  const [keyword, setKeyword] = useState("");
  const { data: ideas, isLoading: ideasLoad } = useQuery({
    queryKey: ["seo", "ideas"],
    queryFn: fetchContentIdeas,
  });
  const { data: keywords, isLoading: kwLoad } = useQuery({
    queryKey: ["seo", "behavioral-keywords"],
    queryFn: fetchBehavioralKeywords,
  });
  const { data: rankings, refetch: searchRank } = useQuery({
    queryKey: ["seo", "rankings", keyword],
    queryFn: () => fetchKeywordRankings(keyword),
    enabled: false,
  });
  const { data: competitors } = useQuery({
    queryKey: ["seo", "competitor-analysis"],
    queryFn: fetchCompetitorAnalysis,
  });
  const { data: audienceOverview, isLoading: audienceLoading, isError: audienceError } = useQuery({
    queryKey: ['seo', 'audience-overview'],
    queryFn: fetchAudienceOverview,
  });
  const { data: aeoHistory, isLoading: aeoLoading, isError: aeoError } = useQuery({
    queryKey: ['seo', 'aeo-history'],
    queryFn: fetchAeoHistory,
  });
  const { data: recommendations, isError: recommendationsError } = useQuery({
    queryKey: ["seo", "ai-recommendations"],
    queryFn: fetchRecommendations,
  });

  return (
    <div className="space-y-8 p-4">
      <SectionTitle>استودیو سئو</SectionTitle>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h2 className="font-bold mb-2">ایده‌های محتوا</h2>
          {ideasLoad ? (
            <Skeleton className="h-20" />
          ) : (
            <ul className="space-y-2">
              {ideas?.slice(0, 5).map((idea: any, i: number) => (
                <li
                  key={i}
                  className="p-2 bg-white dark:bg-gray-800 rounded shadow"
                >
                  {idea.title || idea.keyword}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h2 className="font-bold mb-2">کلمات کلیدی رفتاری</h2>
          {kwLoad ? (
            <Skeleton className="h-20" />
          ) : (
            <ul className="space-y-2">
              {keywords?.slice(0, 5).map((kw: any, i: number) => (
                <li
                  key={i}
                  className="p-2 bg-white dark:bg-gray-800 rounded shadow"
                >
                  {kw.keyword}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
        <h2 className="font-bold mb-2">بررسی رتبه کلمه کلیدی</h2>
        <div className="flex gap-2">
          <FormInput
            type="text"
            name="keyword"
            placeholder="کلمه کلیدی..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <CustomButton onClick={() => searchRank()} label="جستجو" />
        </div>
        {rankings && (
          <pre className="mt-4 text-sm">
            {JSON.stringify(rankings, null, 2)}
          </pre>
        )}
      </div> */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
        <h2 className="font-bold mb-2">بررسی رتبه کلمه کلیدی</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchRank()}
            placeholder="کلمه کلیدی..."
            className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <CustomButton onClick={() => searchRank()} label="جستجو" />
        </div>
        {rankings && (
          <pre className="mt-4 text-sm">
            {JSON.stringify(rankings, null, 2)}
          </pre>
        )}
      </div>
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
        <h2 className="font-bold mb-2">هوشمندی مخاطبان — ۳۰ روز گذشته</h2>
        {audienceLoading ? <Skeleton className="h-20" /> : audienceError ? (
          <p className="text-sm text-red-500">داده‌های تجمیعی مخاطبان در دسترس نیست.</p>
        ) : audienceOverview ? (
          <div className="space-y-3">
            <div className="text-sm">
              تکمیل پروفایل: {audienceOverview.profileCompletion?.status === "available" ? `${Math.round(audienceOverview.profileCompletion.rate * 100)}% (${audienceOverview.profileCompletion.completed}/${audienceOverview.profileCompletion.registered})` : audienceOverview.profileCompletion?.status === "suppressed" ? "پنهان به‌دلیل حداقل اندازه گروه" : "داده‌ای موجود نیست"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="text-xs font-semibold mb-1">رفتار و تعامل</div>
                {audienceOverview.behavioralFunnel?.map((item: any) => (
                  <div key={item.step} className="text-xs flex justify-between gap-2 py-1">
                    <span>{item.label}</span>
                    <span>{item.status === "available" ? `${item.users} کاربر · ${item.events} رویداد` : item.status === "suppressed" ? "پنهان" : "بدون داده"}</span>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-semibold mb-1">پذیرش قابلیت‌ها</div>
                {Object.entries(audienceOverview.featureAdoption ?? {}).map(([key, item]: [string, any]) => (
                  <div key={key} className="text-xs flex justify-between gap-2 py-1">
                    <span>{key}</span>
                    <span>{item.status === "available" ? `${item.users} کاربر` : item.status === "suppressed" ? "پنهان" : "بدون داده"}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="text-xs font-semibold mb-1">نتایج تعامل</div>
                {Object.entries(audienceOverview.interactionOutcomes ?? {}).map(([key, item]: [string, any]) => (
                  <div key={key} className="text-xs flex justify-between gap-2 py-1">
                    <span>{{ like: "علاقه‌مندی", superlike: "علاقه‌مندی ویژه", skip: "رد پیشنهاد", match: "تطابق" }[key] ?? key}</span>
                    <span>{item.status === "available" ? `${item.users} کاربر · ${item.events} رویداد` : item.status === "suppressed" ? "پنهان" : "بدون داده"}</span>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-semibold mb-1">خریدهای تأییدشده (ناخالص)</div>
                {audienceOverview.paidPurchasesByCurrency?.length ? audienceOverview.paidPurchasesByCurrency.map((item: any) => (
                  <div key={item.currency} className="text-xs flex justify-between gap-2 py-1">
                    <span>{item.currency}</span>
                    <span>{item.status === "available" ? `${item.users} خریدار · ${item.payments} پرداخت · ${item.grossAmountStoredUnits} ${item.amountUnit ?? "واحد ذخیره‌شده"}` : "پنهان به‌دلیل حداقل اندازه گروه"}</span>
                  </div>
                )) : <p className="text-xs text-gray-500">داده پرداخت تأییدشده‌ای موجود نیست.</p>}
              </div>
            </div>
            <p className="text-xs text-gray-500">حداقل اندازه هر گروه: {audienceOverview.minimumCohortSize ?? 20}. داده فردی نمایش داده نمی‌شود.</p>
            {audienceOverview.limitations?.map((item: string, index: number) => <p key={index} className="text-xs text-gray-500">• {item}</p>)}
          </div>
        ) : <p className="text-sm text-gray-500">داده‌ای موجود نیست.</p>}
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
        <h2 className="font-bold mb-2">روند تاریخی AEO</h2>
        {aeoLoading ? <Skeleton className="h-16" /> : aeoError ? (
          <p className="text-sm text-red-500">تاریخچه AEO در دسترس نیست.</p>
        ) : aeoHistory?.status === "unavailable" ? (
          <p className="text-sm text-gray-500">نام برند در تنظیمات بک‌اند مشخص نشده است.</p>
        ) : aeoHistory?.data?.length ? (
          <div className="space-y-2">
            {aeoHistory.data.slice(-5).reverse().map((item: any, index: number) => (
              <div key={item.date ?? index} className="flex flex-wrap justify-between gap-2 text-sm border-b dark:border-gray-700 pb-2">
                <span>{item.date ?? "—"}</span>
                <span>نرخ ذکر برند: {item.mention_rate == null ? "—" : `${Math.round(item.mention_rate * 100)}%`}</span>
                <span>موفق: {item.checked_count ?? 0} · خطا: {item.failed_count ?? 0}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">هنوز بررسی AEO ذخیره‌شده‌ای وجود ندارد؛ در این صفحه فراخوانی خودکار انجام نمی‌شود.</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
          <h2 className="font-bold mb-2">تحلیل رقبا</h2>
          {competitors?.status === "unavailable" ? (
            <p className="text-sm text-gray-500">داده رقبا نمایش داده نمی‌شود؛ منبع معتبر ترافیک و بک‌لینک رقبا متصل نیست.</p>
          ) : Array.isArray(competitors) && competitors.length > 0 ? (
            <ul className="space-y-2">
              {competitors.map((c: any) => (
                <li key={c.competitor} className="flex justify-between">
                  <span>{c.competitor}</span>
                  <span>همپوشانی: {c.overlap}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">داده معتبر رقبا موجود نیست.</p>
          )}
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow">
          <h2 className="font-bold mb-2">اقدام‌های پیشنهادی بر اساس داده‌های اندازه‌گیری‌شده</h2>
          {recommendationsError ? (
            <p className="text-sm text-red-500">دریافت پیشنهادهای سئو ناموفق بود؛ این وضعیت به معنی نبود پیشنهاد نیست.</p>
          ) : Array.isArray(recommendations) && recommendations.length > 0 ? (
            <ul className="space-y-3">
              {recommendations.map((rec: any, i: number) => (
                <li key={i} className="text-sm border-b dark:border-gray-700 pb-2">
                  <div className="font-semibold">{rec.title ?? "پیشنهاد سئو"}</div>
                  <p className="mt-1">{rec.description ?? "—"}</p>
                  {rec.impact && <p className="text-xs text-gray-500 mt-1">{rec.impact}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">بر اساس داده‌های فعلی، اقدام پیشنهادی قابل اتکایی موجود نیست.</p>
          )}
          <p className="text-xs text-gray-500 mt-3">
            پیشنهادگر تعاملی AI-012 هنوز به منبع تعاملات معتبر و چرخه آموزش تأییدشده متصل نیست؛ خروجی این بخش را نباید پیشنهاد آن مدل تلقی کرد.
          </p>
        </div>
      </div>
    </div>
  );
}

export default withPageProtection(SeoStudioPage, {
  panelPermission: "view_growth_panel",
  itemPermissions: "edit_content",
});
