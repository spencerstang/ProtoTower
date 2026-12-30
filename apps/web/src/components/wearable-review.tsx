import {
  dailyMeasures,
  type dailyReview,
  shiftDate,
  type DailyMeasure,
} from "@protostack/outcomes-engine";
import type { PersonalTower } from "@protostack/tower-engine";
import Link from "next/link";
import { loadReview } from "@/lib/whoop/review";

function valueText(key: DailyMeasure, value: number | null, difference = false) {
  if (value === null) return "—";
  const unit = dailyMeasures[key].unit;
  const rounded = Number(value.toFixed(key === "sleep" ? 0 : 1));
  return (
    (difference && rounded > 0 ? "+" : "") +
    rounded +
    " " +
    (difference && unit === "%" ? "pp" : unit)
  );
}

function Measure({
  measure,
  review,
}: {
  measure: DailyMeasure;
  review: ReturnType<typeof dailyReview>;
}) {
  const { series, week, baseline, change } = review;
  const maximum = Math.max(1, ...series.map((point) => point.value ?? 0));
  return (
    <article>
      <h3>{dailyMeasures[measure].name}</h3>
      <dl>
        <div>
          <dt>Baseline</dt>
          <dd>{valueText(measure, baseline.mean)}</dd>
          <dd>
            <small>
              {baseline.count}/{baseline.days} nights
            </small>
          </dd>
        </div>
        <div>
          <dt>
            Last {week.days} {week.days === 1 ? "night" : "nights"}
          </dt>
          <dd>{valueText(measure, week.mean)}</dd>
          <dd>
            <small>
              {week.count}/{week.days} nights
            </small>
          </dd>
        </div>
        <div>
          <dt>Change</dt>
          <dd>{valueText(measure, change, true)}</dd>
        </div>
      </dl>
      <svg aria-hidden="true" viewBox={`0 0 ${series.length * 10} 52`} preserveAspectRatio="none">
        {series.map(({ date, value }, i) => (
          <rect
            key={date}
            x={i * 10 + 1}
            y={value === null ? 50 : 50 - (48 * value) / maximum}
            width="8"
            height={value === null ? 2 : Math.max(1, (48 * value) / maximum)}
            rx="1"
            fill={value === null ? "#c6bdcf" : i < 14 ? "#726685" : "#543da1"}
          />
        ))}
        <path d="M140 0V52" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 2" />
      </svg>
      <details>
        <summary>Daily readings</summary>
        <table>
          <thead>
            <tr>
              <th>Wake date</th>
              <th>Phase</th>
              <th>Reading</th>
            </tr>
          </thead>
          <tbody>
            {series.map(({ date, value }, index) => (
              <tr key={date}>
                <td>{date}</td>
                <td>{index < 14 ? "Baseline" : "Review"}</td>
                <td>{valueText(measure, value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </article>
  );
}

export async function WearableReview({ tower }: { tower: PersonalTower }) {
  const result = await loadReview({ tower });
  if (!result) return null;
  const settings = (
    <Link prefetch={false} href="/account/whoop">
      Manage WHOOP
    </Link>
  );
  if (result.status === "unlinked") return <p>{settings} to add private readings to this tower.</p>;
  if (result.status === "ended") return <p>30-day pilot ended. {settings} to disconnect.</p>;
  if (result.status === "unavailable") {
    return (
      <p role="status">
        WHOOP readings are unavailable. Reload shortly or disconnect and reconnect. Your check-ins
        still work. {settings}
      </p>
    );
  }
  const { reviews, activity, selected, weekFrom, today, from } = result;
  return (
    <section className="wearable-card" id="wearable" aria-labelledby="wearable-title">
      <p className="eyebrow">Private · WHOOP</p>
      <h2 id="wearable-title">Weekly progress</h2>
      <p>
        {weekFrom} to {today} · compared with {from} to {shiftDate(selected.since, -1)}.
      </p>
      {activity ? (
        <p>
          Practice recorded this week · {activity.marks} protocol marks for periods starting in this
          window and {activity.blocks} dated practice entries. Unmarked practices are unknown.
        </p>
      ) : (
        <p>Practice history unavailable.</p>
      )}
      {selected.revision !== tower.revision && (
        <p role="status">
          This tower changed since you selected these measures. The review spans revisions{" "}
          {selected.revision} to {tower.revision}.
        </p>
      )}
      <p>
        Bars show the longest scored sleep per local wake date. The dotted line marks the start of
        tracking. Gaps are unknown. Changes compare averages and cannot establish cause. Percentage
        changes use percentage points (pp).
      </p>
      <div className="wearable-grid">
        {reviews.map((item) => (
          <Measure key={item.measure} {...item} />
        ))}
      </div>
      {settings}
    </section>
  );
}
