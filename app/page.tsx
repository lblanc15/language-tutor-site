import type { Metadata } from "next";
import { getDb } from "@/lib/db";
import { getAcceptingEnrollments } from "@/lib/enrollment/slots";
import { Faq } from "./components/Faq";
import { Founders } from "./components/Founders";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Navigation } from "./components/Navigation";
import { NavigationMobile } from "./components/NavigationMobile";
import { Courses } from "./components/Courses";
import { Contact } from "./components/Contact";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default async function Page() {
  let acceptingEnrollments = true;
  try {
    const db = await getDb();
    acceptingEnrollments = await getAcceptingEnrollments(db);
  } catch {
    acceptingEnrollments = true;
  }

  return (
    <main className="w-full h-full relative pb-23 lg:pb-0 pt-0">
      <Navigation acceptingEnrollments={acceptingEnrollments} />
      <NavigationMobile />
      <Hero acceptingEnrollments={acceptingEnrollments} />
      <Courses />
      <Founders />
      <Faq />
      <Contact />
      <Footer />
    </main>
  );
}
