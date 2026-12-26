import { createPublicAdminClient } from "@/lib/supabase/server";
import Navbar from "@/components/marketing/Navbar";
import HeroSection from "@/components/marketing/HeroSection";
import FeaturedCohort from "@/components/marketing/FeaturedCohort";
import StatsSection from "@/components/marketing/StatsSection";
import PainPoints from "@/components/marketing/PainPoints";
import BonusStack from "@/components/marketing/BonusStack";
import CourseCatalog from "@/components/marketing/CourseCatalog";
import LeaderboardSection from "@/components/marketing/LeaderboardSection";
import InstructorSection from "@/components/marketing/InstructorSection";
import FAQSection from "@/components/marketing/FAQSection";
import Footer from "@/components/marketing/Footer";
import FloatingCTA from "@/components/marketing/FloatingCTA";
import LaunchOfferPopup from "@/components/marketing/LaunchOfferPopup";
import LuckyWinnerPopup from "@/components/marketing/LuckyWinnerPopup";

export const revalidate = 60;

async function getHomeData() {
  try {
    const supabase = createPublicAdminClient();

    // Cohort settings (featured live session)
    const { data: cohort } = await supabase
      .from("cohort_settings")
      .select("*")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .single();

    // Site settings (stats, ticker, hero content)
    const { data: settings } = await supabase
      .from("site_settings")
      .select("key, value");

    // Published courses
    const { data: courses } = await supabase
      .from("courses")
      .select("id, title, description, price_inr, course_duration_hours, difficulty_level, slug")
      .eq("status", "published")
      .order("order_index", { ascending: true });

    // Top 15 Referral Leaderboard (non-fatal if table not yet created)
    let leaderboardEntries: { slNo: number; name: string; referrals: number }[] = [];
    try {
      const { data: leaders } = await supabase
        .from("referral_codes")
        .select("owner_name, referrals_count")
        .gt("referrals_count", 0)
        .not("owner_email", "like", "%@procareerlabs.internal")
        .order("referrals_count", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(15);

      leaderboardEntries = (leaders ?? []).map(
        (row: { owner_name: string; referrals_count: number }, idx: number) => ({
          slNo: idx + 1,
          name: row.owner_name,
          referrals: row.referrals_count,
        })
      );
    } catch {}

    const settingsMap = Object.fromEntries(
      (settings ?? []).map((s: { key: string; value: string }) => [s.key, s.value])
    );

    return { cohort, settingsMap, courses, leaderboardEntries };
  } catch {
    // DB not configured yet — return nulls (fallback to defaults)
    return { cohort: null, settingsMap: {}, courses: null, leaderboardEntries: [] };
  }
}

export default async function HomePage() {
  const { cohort, settingsMap, courses, leaderboardEntries } = await getHomeData();

  let tickerItems: string[] | undefined;
  try {
    tickerItems = settingsMap.ticker_items ? JSON.parse(settingsMap.ticker_items) : undefined;
  } catch {
    tickerItems = undefined;
  }

  // Hero content from admin (all optional — empty strings fall through to defaults)
  const heroContent = {
    headline: settingsMap.hero_headline || "",
    subheadline: settingsMap.hero_subheadline || "",
    badgeText: settingsMap.hero_badge_text || "",
    ctaText: settingsMap.hero_cta_text || "",
    ratingValue: settingsMap.hero_rating_value || "4.9",
    ratingLabel: settingsMap.hero_rating_label || "Avg Rating",
    studentsCount: settingsMap.hero_students_count || "12K+",
    studentsLabel: settingsMap.hero_students_label || "Professionals Trained",
    imageUrl: settingsMap.hero_image_url || "",
  };

  // Stats from admin
  const stat1 = { value: settingsMap.stat1_value, label: settingsMap.stat1_label };
  const stat2 = { value: settingsMap.stat2_value, label: settingsMap.stat2_label };
  const stat3 = { value: settingsMap.stat3_value, label: settingsMap.stat3_label };
  const stat4 = { value: settingsMap.stat4_value, label: settingsMap.stat4_label };

  // Pain Points from admin CMS
  let painPointsItems: string[] | undefined;
  try {
    painPointsItems = settingsMap.pain_points_items ? JSON.parse(settingsMap.pain_points_items) : undefined;
  } catch {
    painPointsItems = undefined;
  }

  // Free Bonuses from admin CMS
  let bonusesItems: { title: string; value: number; description: string }[] | undefined;
  try {
    bonusesItems = settingsMap.bonuses_items ? JSON.parse(settingsMap.bonuses_items) : undefined;
  } catch {
    bonusesItems = undefined;
  }

  // Instructor from admin CMS
  let instructorCredentials: string[] | undefined;
  try {
    instructorCredentials = settingsMap.instructor_credentials
      ? JSON.parse(settingsMap.instructor_credentials)
      : undefined;
  } catch {
    instructorCredentials = undefined;
  }

  let instructorStats: { label: string; value: string }[] | undefined;
  try {
    instructorStats = settingsMap.instructor_stats
      ? JSON.parse(settingsMap.instructor_stats)
      : undefined;
  } catch {
    instructorStats = undefined;
  }

  // FAQ from admin CMS
  let faqItems: { q: string; a: string }[] | undefined;
  try {
    faqItems = settingsMap.faq_items
      ? JSON.parse(settingsMap.faq_items)
      : undefined;
  } catch {
    faqItems = undefined;
  }

  return (
    <main style={{ background: "var(--bg-page)", minHeight: "100vh", color: "var(--text-primary)" }}>
      {/* Unified Ticker + Nav Header */}
      <Navbar tickerItems={tickerItems} />

      {/* Hero */}
      <HeroSection cohort={cohort} heroContent={heroContent} />

      {/* Social Proof Stats */}
      <StatsSection stat1={stat1} stat2={stat2} stat3={stat3} stat4={stat4} />

      <div className="section-divider" />

      {/* Featured Cohort — dynamic from admin */}
      <FeaturedCohort cohort={cohort} />

      <div className="section-divider" />

      {/* Pain Points — interactive */}
      <PainPoints
        badge={settingsMap.pain_points_badge}
        title={settingsMap.pain_points_title}
        subtitle={settingsMap.pain_points_subtitle}
        items={painPointsItems}
      />

      <div className="section-divider" />

      {/* Bonus Stack — swapped in place of How It Works */}
      <BonusStack
        badge={settingsMap.bonuses_badge}
        title={settingsMap.bonuses_title}
        subtitle={settingsMap.bonuses_subtitle}
        bonuses={bonusesItems}
      />

      <div className="section-divider" />

      {/* Course Catalog */}
      <CourseCatalog
        courses={courses ?? undefined}
        badgeText={settingsMap.catalog_badge_text}
        heading={settingsMap.catalog_heading}
        subtitle={settingsMap.catalog_subtitle}
      />

      <div className="section-divider" />

      {/* Top 15 Referral Leaderboard */}
      <LeaderboardSection entries={leaderboardEntries} />

      <div className="section-divider" />

      {/* Instructor */}
      <InstructorSection
        badge={settingsMap.instructor_badge}
        name={settingsMap.instructor_name}
        bio={settingsMap.instructor_bio}
        imageUrl={settingsMap.instructor_image_url}
        credentials={instructorCredentials}
        stats={instructorStats}
        ctaText={settingsMap.instructor_cta_text}
        ctaLink={settingsMap.instructor_cta_link}
      />

      <div className="section-divider" />

      {/* FAQ */}
      <FAQSection
        badge={settingsMap.faq_badge}
        title={settingsMap.faq_title}
        faqs={faqItems}
      />

      {/* Footer */}
      <Footer workshops={courses ?? undefined} />

      {/* Floating CTA (sticky bottom) */}
      <FloatingCTA cohort={cohort} />

      {/* Launch Offer Popup */}
      <LaunchOfferPopup />

      {/* Lucky Winner Side Popup (slides in after 1st page) */}
      <LuckyWinnerPopup />
    </main>
  );
}
