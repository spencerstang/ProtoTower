import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getHomeCheckIn } from "@/lib/home-check-in";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CustomGoalForm } from "./custom-goal-form";
import styles from "./homepage.module.css";

export const metadata: Metadata = {
  description: "Choose a goal, try a plan, and check in to see what helps you make progress.",
};

const goalChoices = [
  { label: "Remember people’s names", href: "/goals/featured/remember-names" },
  { label: "Reconnect with an old friend", href: "/goals/reach-out-to-an-old-friend" },
  { label: "Fit in a workout", href: "/goals/fit-in-one-workout" },
] as const;

export default async function LandingPage() {
  const checkIn = await getHomeCheckIn();
  return (
    <main className={styles["homepage"]} id="main-content">
      <SiteHeader />
      <section className={styles["hero"]} aria-labelledby="homepage-heading">
        <div className={styles["heroInner"]}>
          <div className={styles["intro"]}>
            {checkIn ? (
              <>
                <h1 id="homepage-heading">Your next check-in</h1>
                <p>{checkIn.title}</p>
                <Link className={styles["primary"]} href={checkIn.href}>
                  Check in
                </Link>
                <a className={styles["more"]} href="#choose-goal">
                  Choose another goal
                </a>
              </>
            ) : (
              <>
                <h1 id="homepage-heading">What would you like to improve?</h1>
                <p>Pick a goal, try a plan, and see what works for you.</p>
                <GoalPicker />
              </>
            )}
          </div>
          <Image
            className={styles["tower"]}
            src="/precision-tower.webp"
            alt=""
            width={1024}
            height={1024}
            unoptimized
            fetchPriority="high"
          />
        </div>
      </section>
      {checkIn && (
        <section
          id="choose-goal"
          className={styles["secondaryPicker"]}
          aria-labelledby="another-goal"
        >
          <h2 id="another-goal">What would you like to improve?</h2>
          <GoalPicker />
        </section>
      )}
      <SiteFooter />
    </main>
  );
}

function GoalPicker() {
  return (
    <div className={styles["picker"]}>
      <ul className={styles["choices"]} aria-label="Choose a goal">
        {goalChoices.map(({ label, href }) => (
          <li key={href}>
            <Link href={href}>
              {label}
              <span aria-hidden="true">↗</span>
            </Link>
          </li>
        ))}
      </ul>
      <CustomGoalForm />
      <Link className={styles["more"]} href="/goals">
        Browse more goals <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
